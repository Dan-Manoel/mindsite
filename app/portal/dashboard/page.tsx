import { redirect } from "next/navigation";
import { PaymentMethod } from "@prisma/client";
import { getClientDashboardData } from "@/app/actions/portal";
import PortalDashboardView from "./PortalDashboardView";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { getAsaasPaymentStatus } from "@/lib/payment/asaas";

export const metadata: Metadata = {
  title: "Área do Cliente | MindSite",
  description: "Gerencie chamados técnicos com SLA e faturas do seu projeto.",
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

function mapAsaasMethod(billingType?: string): PaymentMethod {
  const normalized = (billingType || "").toUpperCase();
  if (normalized === "BOLETO") return PaymentMethod.BOLETO;
  if (normalized === "CREDIT_CARD" || normalized === "DEBIT_CARD") {
    return PaymentMethod.CREDIT_CARD;
  }
  return PaymentMethod.PIX;
}

export default async function ClientDashboardPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const params = searchParams ? await searchParams : {};
  const abaParam =
    typeof params.aba === "string" ? params.aba.toLowerCase() : undefined;
  const initialTab: "TICKETS" | "BILLING" | "EMAILS" =
    abaParam === "faturas"
      ? "BILLING"
      : abaParam === "emails"
      ? "EMAILS"
      : "TICKETS";

  // Reconciliação síncrona idempotente via Asaas API v3 para faturas abertas com asaasPaymentId
  if (user?.id) {
    try {
      const paymentParam =
        typeof params.payment === "string" ? params.payment : undefined;
      const invoiceRefParam =
        typeof params.invoice === "string"
          ? params.invoice
          : typeof params.order_nsu === "string"
          ? params.order_nsu
          : undefined;

      const openAsaasInvoices = await prisma.invoice.findMany({
        where: {
          userId: user.id,
          status: { in: ["PENDING", "OVERDUE"] },
          asaasPaymentId: { not: null },
          ...(invoiceRefParam
            ? {
                OR: [
                  { invoiceNumber: invoiceRefParam },
                  { id: invoiceRefParam },
                  { asaasPaymentId: invoiceRefParam },
                ],
              }
            : {}),
        },
        orderBy: { dueDate: "asc" },
        take: paymentParam === "success" ? 5 : 3,
        include: {
          items: {
            include: {
              installment: true,
            },
          },
        },
      });

      for (const invoice of openAsaasInvoices) {
        if (!invoice.asaasPaymentId) continue;

        const asaasStatus = await getAsaasPaymentStatus(invoice.asaasPaymentId);
        const normalizedStatus = (asaasStatus?.status || "").toUpperCase();

        if (
          normalizedStatus === "RECEIVED" ||
          normalizedStatus === "CONFIRMED" ||
          normalizedStatus === "RECEIVED_IN_CASH"
        ) {
          const paidAtRaw =
            asaasStatus?.paymentDate || asaasStatus?.confirmedDate;
          const paidAtDate = paidAtRaw
            ? new Date(
                paidAtRaw.includes("T")
                  ? paidAtRaw
                  : `${paidAtRaw}T12:00:00.000Z`
              )
            : new Date();
          const safePaidAt = isNaN(paidAtDate.getTime())
            ? new Date()
            : paidAtDate;

          await prisma.$transaction(async (tx) => {
            const fresh = await tx.invoice.findUnique({
              where: { id: invoice.id },
              select: { status: true },
            });
            if (!fresh || fresh.status === "PAID") return;

            await tx.invoice.update({
              where: { id: invoice.id },
              data: {
                status: "PAID",
                paidAt: safePaidAt,
                paymentMethod: mapAsaasMethod(asaasStatus?.billingType),
                billingType: asaasStatus?.billingType || invoice.billingType,
                receiptUrl:
                  asaasStatus?.transactionReceiptUrl || invoice.receiptUrl,
              },
            });

            const itemIds = invoice.items.map((it) => it.id);
            if (itemIds.length > 0) {
              await tx.contractInstallment.updateMany({
                where: { invoiceItemId: { in: itemIds } },
                data: { status: "PAID" },
              });
            }

            for (const item of invoice.items) {
              if (
                item.installment?.contractId &&
                item.installment.status !== "PAID"
              ) {
                await tx.contract.update({
                  where: { id: item.installment.contractId },
                  data: { paidAmount: { increment: item.amount } },
                });
              }
            }

            await tx.auditLog.create({
              data: {
                userId: invoice.userId,
                action: "WEBHOOK_PAYMENT_CONFIRMED",
                details: {
                  provider: "ASAAS",
                  source: "SYNC_PORTAL_RECONCILIATION",
                  invoiceId: invoice.id,
                  invoiceNumber: invoice.invoiceNumber,
                  asaasPaymentId: invoice.asaasPaymentId,
                  asaasStatus: normalizedStatus,
                  billingType: asaasStatus?.billingType || null,
                  timestamp: new Date().toISOString(),
                },
              },
            });
          });
        }
      }
    } catch (reconcileError: unknown) {
      console.error("[Asaas Sync Settle Error]:", reconcileError);
    }
  }

  let data;
  try {
    data = await getClientDashboardData();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("Erro ao carregar área do cliente:", message);
    redirect("/login");
  }

  return (
    <PortalDashboardView
      data={data}
      isFirstLogin={data.isFirstLogin}
      initialTab={initialTab}
    />
  );
}
