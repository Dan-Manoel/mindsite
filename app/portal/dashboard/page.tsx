import { redirect } from "next/navigation";
import { getClientDashboardData } from "@/app/actions/portal";
import PortalDashboardView from "./PortalDashboardView";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { verifyInfinitePayPayment } from "@/lib/payment/infinitepay";

export const metadata: Metadata = {
  title: "Área do Cliente | MindSite",
  description: "Gerencie chamados técnicos com SLA e faturas do seu projeto.",
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function ClientDashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  try {
    const params = searchParams ? await searchParams : {};
    const isPaymentSuccess = params.payment === "success";

    const orderNsu =
      typeof params.order_nsu === "string"
        ? params.order_nsu
        : typeof params.orderNsu === "string"
        ? params.orderNsu
        : undefined;

    const transactionNsu =
      typeof params.transaction_nsu === "string"
        ? params.transaction_nsu
        : typeof params.transaction_id === "string"
        ? params.transaction_id
        : undefined;

    const slug =
      typeof params.slug === "string"
        ? params.slug
        : typeof params.invoice_slug === "string"
        ? params.invoice_slug
        : undefined;

    const receiptUrl =
      typeof params.receipt_url === "string" ? params.receipt_url : undefined;
    const captureMethodParam =
      typeof params.capture_method === "string"
        ? params.capture_method.toLowerCase()
        : "pix";

    if (isPaymentSuccess && (orderNsu || transactionNsu || slug)) {
      console.info("[Sync Settle] Retorno de pagamento detectado. Verificando na InfinitePay:", {
        orderNsu,
        slug,
        transactionNsu,
        userId: user?.id,
      });

      // Exige confirmação real da API da InfinitePay antes de qualquer baixa no banco
      const verification = await verifyInfinitePayPayment({
        orderNsu,
        transactionNsu,
        slug,
      });

      if (verification.verified && verification.paid) {
        const finalCaptureMethod = (
          verification.captureMethod ||
          captureMethodParam ||
          "pix"
        ).toLowerCase();
        const paymentMethodEnum = finalCaptureMethod === "pix" ? "PIX" : "CREDIT_CARD";
        const finalReceiptUrl = verification.receiptUrl || receiptUrl;

        const orConditions: Array<Record<string, unknown>> = [];

        if (orderNsu) {
          orConditions.push({ invoiceNumber: orderNsu });
          orConditions.push({ gatewayPaymentId: orderNsu });
          orConditions.push({ id: orderNsu });
        }

        if (slug) {
          orConditions.push({ gatewayInvoiceUrl: { contains: slug } });
          orConditions.push({ gatewayPaymentId: slug });
        }

        if (transactionNsu) {
          orConditions.push({ gatewayPaymentId: transactionNsu });
        }

        // 1. Tenta localizar a Invoice diretamente pelos identificadores retornados
        let invoice =
          orConditions.length > 0
            ? await prisma.invoice.findFirst({
                where: { OR: orConditions },
                include: { items: { include: { installment: true } } },
              })
            : null;

        // 2. Fallback caso o orderNsu seja um UUID externo sem Invoice correspondente:
        // busca a Invoice em aberto mais próxima do vencimento do usuário autenticado
        if (!invoice && user?.id) {
          console.warn(
            "[Sync Settle] Pagamento confirmado na InfinitePay para orderNsu externo. Localizando fatura/parcela aberta do usuário autenticado."
          );
          invoice = await prisma.invoice.findFirst({
            where: {
              userId: user.id,
              status: { in: ["PENDING", "OVERDUE"] },
            },
            orderBy: { dueDate: "asc" },
            include: { items: { include: { installment: true } } },
          });
        }

        if (invoice && invoice.status !== "PAID") {
          await prisma.$transaction(async (tx) => {
            await tx.invoice.update({
              where: { id: invoice.id },
              data: {
                status: "PAID",
                paidAt: new Date(),
                receiptUrl: finalReceiptUrl || invoice.receiptUrl,
                paymentMethod: paymentMethodEnum,
                gatewayPaymentId:
                  transactionNsu || orderNsu || slug || invoice.gatewayPaymentId,
              },
            });

            await tx.contractInstallment.updateMany({
              where: {
                invoiceItemId: { in: invoice.items.map((it) => it.id) },
              },
              data: { status: "PAID" },
            });

            for (const item of invoice.items) {
              if (item.installment?.contractId) {
                await tx.contract.update({
                  where: { id: item.installment.contractId },
                  data: { paidAmount: { increment: item.amount } },
                });
              }
            }
          });

          console.info(
            `[Sync Settle Success] Fatura #${invoice.invoiceNumber} confirmada e liquidada com sucesso!`
          );
        } else if (!invoice && user?.id) {
          // 3. Caso não haja Invoice aberta mas exista uma parcela SCHEDULED/BILLED mais próxima do vencimento,
          // cria e liquida a Invoice e atualiza ContractInstallment + Contract.paidAmount atomicamente
          const nextInstallment = await prisma.contractInstallment.findFirst({
            where: {
              status: { in: ["SCHEDULED", "BILLED"] },
              contract: {
                userId: user.id,
                status: "ACTIVE",
              },
            },
            orderBy: { scheduledDate: "asc" },
            include: {
              contract: {
                include: { project: true },
              },
            },
          });

          if (nextInstallment) {
            const generatedInvoiceNumber =
              orderNsu && !orderNsu.includes("-")
                ? `INV-${orderNsu.slice(-6).toUpperCase()}`
                : `INV-${Date.now().toString().slice(-6)}`;

            await prisma.$transaction(async (tx) => {
              const createdInvoice = await tx.invoice.create({
                data: {
                  invoiceNumber: generatedInvoiceNumber,
                  dueDate: nextInstallment.scheduledDate,
                  totalAmount: nextInstallment.amount,
                  status: "PAID",
                  paidAt: new Date(),
                  paymentMethod: paymentMethodEnum,
                  gatewayPaymentId: transactionNsu || orderNsu || slug || generatedInvoiceNumber,
                  receiptUrl: finalReceiptUrl || null,
                  userId: user.id,
                  items: {
                    create: [
                      {
                        description: `${
                          nextInstallment.description ||
                          `Parcela ${nextInstallment.installmentNumber}`
                        } (${nextInstallment.contract.project.name})`,
                        amount: nextInstallment.amount,
                      },
                    ],
                  },
                },
                select: {
                  id: true,
                  invoiceNumber: true,
                  items: { select: { id: true } },
                },
              });

              await tx.contractInstallment.update({
                where: { id: nextInstallment.id },
                data: {
                  status: "PAID",
                  invoiceItemId: createdInvoice.items[0]?.id,
                },
              });

              await tx.contract.update({
                where: { id: nextInstallment.contractId },
                data: {
                  paidAmount: { increment: nextInstallment.amount },
                },
              });
            });

            console.info(
              `[Sync Settle Success] Parcela #${nextInstallment.installmentNumber} reconciliada e liquidada via pagamento confirmado!`
            );
          }
        }
      } else {
        console.warn(
          "[Sync Settle] Retorno ignorado: pagamento não confirmado pela API da InfinitePay.",
          { orderNsu, transactionNsu, slug }
        );
      }
    }
  } catch (reconcileError: unknown) {
    console.error("[Sync Settle Error]:", reconcileError);
  }

  let data;
  try {
    data = await getClientDashboardData();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("Erro ao carregar área do cliente:", message);
    redirect("/login");
  }

  return <PortalDashboardView data={data} isFirstLogin={data.isFirstLogin} />;
}
