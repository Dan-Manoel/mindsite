import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { PaymentMethod } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/resend";
import { revalidatePath } from "next/cache";

interface AsaasWebhookPayment {
  id?: string;
  customer?: string;
  value?: number;
  netValue?: number;
  billingType?: string;
  status?: string;
  dueDate?: string;
  paymentDate?: string;
  clientPaymentDate?: string;
  confirmedDate?: string;
  invoiceUrl?: string;
  bankSlipUrl?: string;
  transactionReceiptUrl?: string;
  externalReference?: string;
}

interface AsaasWebhookPayload {
  id?: string;
  event?: string;
  payment?: AsaasWebhookPayment;
}

function isValidWebhookToken(receivedToken: string | null): boolean {
  const expectedToken = process.env.ASAAS_WEBHOOK_TOKEN?.trim();
  if (!expectedToken || !receivedToken) {
    return false;
  }

  const expectedBuf = Buffer.from(expectedToken, "utf8");
  const receivedBuf = Buffer.from(receivedToken.trim(), "utf8");
  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

function mapAsaasBillingTypeToPaymentMethod(billingType?: string): PaymentMethod {
  const normalized = (billingType || "").toUpperCase();
  if (normalized === "BOLETO") return PaymentMethod.BOLETO;
  if (normalized === "CREDIT_CARD" || normalized === "DEBIT_CARD") {
    return PaymentMethod.CREDIT_CARD;
  }
  return PaymentMethod.PIX;
}

function formatPaymentMethodLabel(billingType?: string): string {
  const normalized = (billingType || "").toUpperCase();
  if (normalized === "BOLETO") return "Boleto Registrado";
  if (normalized === "CREDIT_CARD") return "Cartão de Crédito";
  if (normalized === "DEBIT_CARD") return "Cartão de Débito";
  return "Pix";
}

export async function POST(req: NextRequest) {
  const timestamp = new Date().toISOString();

  // 1. Autenticação obrigatória via header asaas-access-token
  const receivedToken = req.headers.get("asaas-access-token");
  if (!isValidWebhookToken(receivedToken)) {
    console.warn(`[Asaas Webhook] [${timestamp}] Token ausente ou inválido.`);
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: AsaasWebhookPayload;
  try {
    body = (await req.json()) as AsaasWebhookPayload;
  } catch {
    console.warn(`[Asaas Webhook] [${timestamp}] Payload JSON inválido.`);
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const event = (body.event || "").toUpperCase();
  const payment = body.payment;

  if (!event || !payment?.id) {
    return NextResponse.json(
      { received: true, ignored: true, reason: "missing_event_or_payment" },
      { status: 200 }
    );
  }

  try {
    // 2. Localiza a fatura por asaasPaymentId ou externalReference (id ou invoiceNumber)
    const orConditions: Array<Record<string, unknown>> = [
      { asaasPaymentId: payment.id },
    ];
    if (payment.externalReference) {
      orConditions.push({ id: payment.externalReference });
      orConditions.push({ invoiceNumber: payment.externalReference });
    }

    const invoice = await prisma.invoice.findFirst({
      where: { OR: orConditions },
      include: {
        user: true,
        items: {
          include: {
            installment: true,
          },
        },
      },
    });

    if (!invoice) {
      console.info(
        `[Asaas Webhook] [${timestamp}] Fatura não encontrada para payment.id=${payment.id} / ref=${payment.externalReference || "N/A"}.`
      );
      return NextResponse.json(
        { received: true, ignored: true, reason: "invoice_not_found" },
        { status: 200 }
      );
    }

    // 3. Eventos de liquidação: PAYMENT_RECEIVED e PAYMENT_CONFIRMED
    if (event === "PAYMENT_RECEIVED" || event === "PAYMENT_CONFIRMED") {
      // Idempotência estrita
      if (invoice.status === "PAID") {
        console.info(
          `[Asaas Webhook] [${timestamp}] Fatura #${invoice.invoiceNumber} já estava liquidada (idempotente).`
        );
        return NextResponse.json(
          { received: true, alreadyPaid: true },
          { status: 200 }
        );
      }

      const paidAtRaw =
        payment.clientPaymentDate || payment.paymentDate || payment.confirmedDate;
      const paidAtDate = paidAtRaw
        ? new Date(
            paidAtRaw.includes("T") ? paidAtRaw : `${paidAtRaw}T12:00:00.000Z`
          )
        : new Date();
      const safePaidAt = isNaN(paidAtDate.getTime()) ? new Date() : paidAtDate;

      const paymentMethodEnum = mapAsaasBillingTypeToPaymentMethod(
        payment.billingType
      );
      const finalReceiptUrl =
        payment.transactionReceiptUrl || invoice.receiptUrl || null;
      const paidAmountBrl =
        typeof payment.value === "number" && payment.value > 0
          ? payment.value
          : Number(invoice.totalAmount);

      await prisma.$transaction(async (tx) => {
        // A) Atualiza Invoice para PAID
        await tx.invoice.update({
          where: { id: invoice.id },
          data: {
            status: "PAID",
            paidAt: safePaidAt,
            paymentMethod: paymentMethodEnum,
            billingType: payment.billingType || invoice.billingType,
            asaasPaymentId: payment.id,
            receiptUrl: finalReceiptUrl,
            ...(payment.invoiceUrl
              ? {
                  checkoutUrl: payment.invoiceUrl,
                  gatewayInvoiceUrl: payment.invoiceUrl,
                }
              : {}),
            ...(payment.bankSlipUrl ? { bankSlipUrl: payment.bankSlipUrl } : {}),
          },
        });

        // B) Marca ContractInstallment e PendingCharge vinculadas como PAID
        const itemIds = invoice.items.map((it) => it.id);
        if (itemIds.length > 0) {
          await tx.contractInstallment.updateMany({
            where: { invoiceItemId: { in: itemIds } },
            data: { status: "PAID" },
          });
          await tx.pendingCharge.updateMany({
            where: { invoiceItemId: { in: itemIds } },
            data: { status: "PAID" },
          });
        }

        // C) Incrementa Contract.paidAmount apenas para parcelas ainda não liquidadas
        for (const item of invoice.items) {
          if (item.installment?.contractId && item.installment.status !== "PAID") {
            await tx.contract.update({
              where: { id: item.installment.contractId },
              data: { paidAmount: { increment: item.amount } },
            });
          }
        }

        // D) Registra auditoria permanente
        await tx.auditLog.create({
          data: {
            userId: invoice.userId,
            action: "WEBHOOK_PAYMENT_CONFIRMED",
            details: {
              provider: "ASAAS",
              event,
              invoiceId: invoice.id,
              invoiceNumber: invoice.invoiceNumber,
              asaasPaymentId: payment.id,
              billingType: payment.billingType || null,
              paidAmountBrl,
              timestamp,
            },
          },
        });
      });

      try {
        revalidatePath("/admin/dashboard");
        revalidatePath("/portal/dashboard");
        revalidatePath("/admin/clients");
        revalidatePath(`/admin/clients/${invoice.userId}/edit`);
      } catch (revalErr) {
        console.warn("[Asaas Webhook] Aviso na revalidação:", revalErr);
      }

      // E-mail de recibo para o cliente
      if (invoice.user?.email) {
        try {
          const valorExibicao = paidAmountBrl.toFixed(2).replace(".", ",");
          const metodoLabel = formatPaymentMethodLabel(payment.billingType);
          await sendTransactionalEmail({
            from: "MindSite Financeiro <financeiro@mindsite.com.br>",
            to: invoice.user.email,
            bcc: ["contato@mindsite.com.br", "financeiro@mindsite.com.br"],
            subject: `Confirmação de Pagamento: Fatura #${invoice.invoiceNumber}`,
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: auto; padding: 28px; border: 1px solid #e5e5e5; border-radius: 8px; background-color: #ffffff;">
                <div style="margin-bottom: 20px;">
                  <span style="display: inline-block; padding: 4px 10px; background-color: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 4px; font-family: monospace; font-size: 11px; text-transform: uppercase; color: #10b981; font-weight: 700;">
                    [ PAGAMENTO CONFIRMADO ]
                  </span>
                </div>
                <h2 style="color: #002bba; margin: 0 0 12px 0; font-size: 20px;">Pagamento Liquidado com Sucesso!</h2>
                <p style="color: #4b5563; line-height: 1.6; font-size: 14px;">Olá, <strong>${invoice.user.fullName || invoice.user.companyName || "Cliente"}</strong>.</p>
                <p style="color: #4b5563; line-height: 1.6; font-size: 14px;">Confirmamos o recebimento e a liquidação da sua fatura <strong>#${invoice.invoiceNumber}</strong>.</p>
                <div style="background-color: #f9f7f7; border: 1px solid #e5e5e5; border-radius: 6px; padding: 16px; margin: 20px 0;">
                  <p style="margin: 0 0 8px 0; font-size: 13px; color: #0f0f0f;"><strong>Valor Liquidado:</strong> R$ ${valorExibicao}</p>
                  <p style="margin: 0 0 8px 0; font-size: 13px; color: #0f0f0f;"><strong>Método de Pagamento:</strong> ${metodoLabel}</p>
                  <p style="margin: 0; font-size: 13px; color: #0f0f0f;"><strong>Data:</strong> ${safePaidAt.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
                </div>
                ${
                  finalReceiptUrl
                    ? `<p style="margin: 24px 0;"><a href="${finalReceiptUrl}" target="_blank" style="background:#002bba; color:#ffffff; padding:12px 20px; text-decoration:none; border-radius:6px; font-weight:700; font-size:13px; display:inline-block;">Acessar Comprovante Oficial ↗</a></p>`
                    : ""
                }
                <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />
                <p style="font-size: 11px; color: #6b7280; margin: 0;">MindSite Agência Digital · CNPJ 19.725.535/0001-58 · Suporte: contato@mindsite.com.br</p>
              </div>
            `,
          });
        } catch (mailErr) {
          console.error("[Asaas Webhook] Erro ao enviar recibo por e-mail:", mailErr);
        }
      }

      return NextResponse.json(
        { received: true, invoiceNumber: invoice.invoiceNumber },
        { status: 200 }
      );
    }

    // 4. Evento PAYMENT_OVERDUE
    if (event === "PAYMENT_OVERDUE") {
      if (invoice.status === "PENDING") {
        await prisma.invoice.update({
          where: { id: invoice.id },
          data: { status: "OVERDUE" },
        });
        try {
          revalidatePath("/admin/dashboard");
          revalidatePath("/portal/dashboard");
        } catch {
          // ignora erro de revalidação em runtime webhook
        }
      }
      return NextResponse.json({ received: true }, { status: 200 });
    }

    // 5. Eventos PAYMENT_DELETED e PAYMENT_REFUNDED
    if (event === "PAYMENT_DELETED" || event === "PAYMENT_REFUNDED") {
      const nextStatus = event === "PAYMENT_REFUNDED" ? "REFUNDED" : "CANCELLED";

      await prisma.$transaction(async (tx) => {
        await tx.invoice.update({
          where: { id: invoice.id },
          data: { status: nextStatus },
        });

        if (event === "PAYMENT_DELETED") {
          const itemIds = invoice.items.map((it) => it.id);
          if (itemIds.length > 0) {
            await tx.contractInstallment.updateMany({
              where: {
                invoiceItemId: { in: itemIds },
                status: "BILLED",
              },
              data: {
                status: "SCHEDULED",
                invoiceItemId: null,
              },
            });
            await tx.pendingCharge.updateMany({
              where: {
                invoiceItemId: { in: itemIds },
                status: "BILLED",
              },
              data: {
                status: "PENDING",
                invoiceItemId: null,
              },
            });
          }
        }

        await tx.auditLog.create({
          data: {
            userId: invoice.userId,
            action:
              event === "PAYMENT_REFUNDED"
                ? "WEBHOOK_PAYMENT_REFUNDED"
                : "WEBHOOK_PAYMENT_DELETED",
            details: {
              provider: "ASAAS",
              event,
              invoiceId: invoice.id,
              invoiceNumber: invoice.invoiceNumber,
              asaasPaymentId: payment.id,
              previousStatus: invoice.status,
              newStatus: nextStatus,
              timestamp,
            },
          },
        });
      });

      try {
        revalidatePath("/admin/dashboard");
        revalidatePath("/portal/dashboard");
        revalidatePath(`/admin/clients/${invoice.userId}/edit`);
      } catch {
        // ignora erro de revalidação
      }

      return NextResponse.json({ received: true }, { status: 200 });
    }

    // 6. Qualquer outro evento informativo do Asaas retorna 200 para manter a fila saudável
    return NextResponse.json(
      { received: true, ignored: true, event },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    console.error(`[Asaas Webhook] [${timestamp}] Erro interno:`, message);
    return NextResponse.json(
      { error: message, received: false },
      { status: 500 }
    );
  }
}
