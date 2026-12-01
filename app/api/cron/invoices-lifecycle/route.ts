import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/resend";
import {
  ensureAsaasCustomer,
  createAsaasPayment,
  type AsaasBillingType,
} from "@/lib/payment/asaas";
import { getAppBaseUrl } from "@/lib/utils";
import { renderInvoiceEmailHtml } from "@/lib/mail/invoiceTemplate";
import {
  renderInvoiceReminderEmailHtml,
  getInvoiceReminderSubject,
} from "@/lib/mail/invoiceReminderTemplate";
import {
  renderAdminInvoiceOverdueEmailHtml,
  getAdminInvoiceOverdueSubject,
} from "@/lib/mail/adminInvoiceOverdueTemplate";

const EMAIL_FROM =
  process.env.BILLING_EMAIL_FROM ||
  "MindSite Financeiro <financeiro@mindsite.com.br>";
const REPLY_TO = "contato@mindsite.com.br";
const ADMIN_ALERT_EMAIL = "contato@mindsite.com.br";

/**
 * Obtém os componentes de data (ano, mês, dia) no fuso de Brasília (America/Sao_Paulo)
 */
function getBrasiliaDateParts(
  date: Date = new Date()
): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);

  const year = parseInt(parts.find((p) => p.type === "year")!.value, 10);
  const month = parseInt(parts.find((p) => p.type === "month")!.value, 10) - 1; // 0-indexed
  const day = parseInt(parts.find((p) => p.type === "day")!.value, 10);

  return { year, month, day };
}

/**
 * Calcula a janela estrita de 24h de um dia civil no fuso de Brasília (America/Sao_Paulo):
 * - queryStart: 00:00:00.000 BRT (03:00:00.000 UTC)
 * - queryEnd:   23:59:59.999 BRT (02:59:59.999 UTC do dia seguinte)
 */
function getBrasiliaDayRange(offsetDays: number, baseDate: Date = new Date()) {
  const { year, month, day } = getBrasiliaDateParts(baseDate);

  const queryStart = new Date(Date.UTC(year, month, day + offsetDays, 3, 0, 0, 0));
  const queryEnd = new Date(
    Date.UTC(year, month, day + offsetDays + 1, 2, 59, 59, 999)
  );

  const targetDateForDisplay = new Date(
    Date.UTC(year, month, day + offsetDays, 12, 0, 0)
  );
  const dateFormatted = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(targetDateForDisplay);

  return {
    queryStart,
    queryEnd,
    dateFormatted,
  };
}

/**
 * Formata data no padrão brasileiro DD/MM/AAAA no fuso de Brasília
 */
function formatBrDate(date: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
}

interface InvoicePaymentAssets {
  checkoutUrl: string;
  bankSlipUrl: string | null;
  boletoBarcode: string | null;
  pixCopyPaste: string | null;
}

/**
 * Garante que a fatura possua cobrança ativa no Asaas e retorna URLs/códigos de pagamento.
 */
async function ensureInvoiceAsaasAssets(inv: {
  id: string;
  invoiceNumber: string;
  dueDate: Date;
  totalAmount: unknown;
  asaasPaymentId: string | null;
  billingType: string | null;
  checkoutUrl: string | null;
  gatewayInvoiceUrl: string | null;
  bankSlipUrl: string | null;
  boletoBarcode: string | null;
  pixCopyPaste: string | null;
  items: Array<{ description: string; amount: unknown }>;
  user: {
    id: string;
    fullName: string | null;
    companyName: string | null;
    email: string;
    phone: string | null;
    document: string | null;
    asaasCustomerId: string | null;
  };
}): Promise<InvoicePaymentAssets> {
  const existingUrl = inv.checkoutUrl || inv.gatewayInvoiceUrl;
  const isLegacyOrMissing =
    !inv.asaasPaymentId ||
    !existingUrl ||
    existingUrl.includes("infinitepay");

  if (!isLegacyOrMissing && existingUrl) {
    return {
      checkoutUrl: existingUrl,
      bankSlipUrl: inv.bankSlipUrl,
      boletoBarcode: inv.boletoBarcode,
      pixCopyPaste: inv.pixCopyPaste,
    };
  }

  try {
    const asaasCustomerId = await ensureAsaasCustomer(inv.user);
    const isOnlySustainability =
      inv.items.length > 0 &&
      inv.items.every((it) =>
        it.description.toLowerCase().includes("sustenta")
      );
    const billingType: AsaasBillingType =
      inv.billingType === "BOLETO" || isOnlySustainability
        ? "BOLETO"
        : "UNDEFINED";

    const description =
      inv.items.map((it) => it.description).join(" | ") ||
      `Fatura MindSite #${inv.invoiceNumber}`;

    const payment = await createAsaasPayment({
      customer: asaasCustomerId,
      billingType,
      value: Number(inv.totalAmount),
      dueDate: inv.dueDate,
      description,
      externalReference: inv.invoiceNumber,
    });

    const resolvedUrl =
      payment.invoiceUrl ||
      payment.bankSlipUrl ||
      `${getAppBaseUrl()}/portal/dashboard`;

    await prisma.invoice.update({
      where: { id: inv.id },
      data: {
        asaasPaymentId: payment.asaasPaymentId,
        billingType,
        checkoutUrl: resolvedUrl,
        gatewayInvoiceUrl: resolvedUrl,
        bankSlipUrl: payment.bankSlipUrl,
        boletoBarcode: payment.boletoBarcode,
        pixQrCode: payment.pixQrCode,
        pixCopyPaste: payment.pixCopyPaste,
      },
    });

    return {
      checkoutUrl: resolvedUrl,
      bankSlipUrl: payment.bankSlipUrl,
      boletoBarcode: payment.boletoBarcode,
      pixCopyPaste: payment.pixCopyPaste,
    };
  } catch (err) {
    console.warn(
      `[Cron Lifecycle] Erro ao gerar cobrança Asaas para fatura ${inv.invoiceNumber}:`,
      err instanceof Error ? err.message : String(err)
    );
  }

  return {
    checkoutUrl: existingUrl || `${getAppBaseUrl()}/portal/dashboard`,
    bankSlipUrl: inv.bankSlipUrl,
    boletoBarcode: inv.boletoBarcode,
    pixCopyPaste: inv.pixCopyPaste,
  };
}

/**
 * Gera automaticamente faturas (Invoice) no Asaas para:
 * 1) Contratos SUSTAINABILITY ativos com totalAmount > 0 a <= 5 dias do vencimento no mês vigente (billingType: "BOLETO" / DDA + Pix)
 * 2) Parcelas ContractInstallment (SCHEDULED e invoiceItemId == null) a <= 5 dias de vencer (billingType: "UNDEFINED")
 */
async function generateUpcomingInvoices(now: Date, errors: string[]) {
  let generatedSustainability = 0;
  let generatedInstallments = 0;

  const { year, month, day } = getBrasiliaDateParts(now);
  const range5D = getBrasiliaDayRange(5, now);

  // Limites do mês civil corrente em Brasília
  const currentMonthStart = new Date(Date.UTC(year, month, 1, 3, 0, 0, 0));
  const currentMonthEnd = new Date(
    Date.UTC(year, month + 1, 1, 2, 59, 59, 999)
  );
  const daysInCurrentMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthYearLabel = `${String(month + 1).padStart(2, "0")}/${year}`;

  // 1. Contratos de Sustentação Mensal (ACTIVE e totalAmount > 0) -> BOLETO (DDA + Pix)
  try {
    const activeSustContracts = await prisma.contract.findMany({
      where: {
        contractType: "SUSTAINABILITY",
        status: "ACTIVE",
        totalAmount: { gt: 0 },
      },
      include: {
        user: true,
        project: true,
      },
    });

    for (const contract of activeSustContracts) {
      try {
        const rawDueDay = contract.startDate.getUTCDate();
        const effectiveDueDay = Math.min(rawDueDay, daysInCurrentMonth);

        // Só gera se estivermos a <= 5 dias do dia de vencimento no mês vigente
        if (effectiveDueDay - day > 5) {
          continue;
        }

        const existingSustInvoice = await prisma.invoice.findFirst({
          where: {
            userId: contract.userId,
            status: { not: "CANCELLED" },
            dueDate: {
              gte: currentMonthStart,
              lte: currentMonthEnd,
            },
            items: {
              some: {
                description: {
                  contains: "Sustentação",
                  mode: "insensitive",
                },
              },
            },
          },
          select: { id: true },
        });

        if (existingSustInvoice) {
          continue;
        }

        const amountNum = Number(contract.totalAmount);
        const dueDate = new Date(
          Date.UTC(year, month, effectiveDueDay, 12, 0, 0, 0)
        );
        const invoiceNumber = `INV-${year}${String(month + 1).padStart(
          2,
          "0"
        )}-${Math.floor(1000 + Math.random() * 9000)}`;
        const itemDescription = `${
          contract.title || `Sustentação Mensal — ${contract.project.name}`
        } (${monthYearLabel})`;

        const asaasCustomerId = await ensureAsaasCustomer(contract.user);
        const payment = await createAsaasPayment({
          customer: asaasCustomerId,
          billingType: "BOLETO",
          value: amountNum,
          dueDate,
          description: itemDescription,
          externalReference: invoiceNumber,
        });

        const checkoutUrl =
          payment.invoiceUrl ||
          payment.bankSlipUrl ||
          `${getAppBaseUrl()}/portal/dashboard`;

        await prisma.invoice.create({
          data: {
            invoiceNumber,
            dueDate,
            totalAmount: amountNum,
            status: "PENDING",
            paymentMethod: "BOLETO",
            asaasPaymentId: payment.asaasPaymentId,
            billingType: "BOLETO",
            checkoutUrl,
            gatewayInvoiceUrl: checkoutUrl,
            bankSlipUrl: payment.bankSlipUrl,
            boletoBarcode: payment.boletoBarcode,
            pixQrCode: payment.pixQrCode,
            pixCopyPaste: payment.pixCopyPaste,
            userId: contract.userId,
            items: {
              create: [
                {
                  description: itemDescription,
                  amount: amountNum,
                },
              ],
            },
          },
        });

        // Dispara e-mail oficial da fatura emitida
        try {
          const clientName =
            contract.user.fullName || contract.user.companyName || "Cliente";
          const recipients = [contract.user.email];
          if (
            contract.user.secondaryEmail &&
            contract.user.secondaryEmail !== contract.user.email
          ) {
            recipients.push(contract.user.secondaryEmail);
          }

          const emailHtml = renderInvoiceEmailHtml({
            clientName,
            invoiceNumber,
            totalAmount: amountNum,
            dueDate: formatBrDate(dueDate),
            items: [{ description: itemDescription, amount: amountNum }],
            paymentUrl: checkoutUrl,
            bankSlipUrl: payment.bankSlipUrl,
            boletoBarcode: payment.boletoBarcode,
            pixCopyPaste: payment.pixCopyPaste || undefined,
          });

          await sendTransactionalEmail({
            from: EMAIL_FROM,
            replyTo: REPLY_TO,
            to: recipients,
            subject: `Nova Fatura Disponível: #${invoiceNumber} (R$ ${amountNum
              .toFixed(2)
              .replace(".", ",")})`,
            html: emailHtml,
          });
        } catch (mailErr) {
          console.error(
            `[Cron Lifecycle] Fatura #${invoiceNumber} gerada, mas falha no envio do e-mail:`,
            mailErr
          );
        }

        generatedSustainability++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(
          `Erro ao gerar fatura de sustentação (contrato ${contract.id}): ${msg}`
        );
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(`Erro ao buscar contratos SUSTAINABILITY: ${msg}`);
  }

  // 2. Parcelas ContractInstallment (SCHEDULED e invoiceItemId == null) -> UNDEFINED (Pix/Cartão/Boleto)
  try {
    const dueInstallments = await prisma.contractInstallment.findMany({
      where: {
        status: "SCHEDULED",
        invoiceItemId: null,
        scheduledDate: {
          lte: range5D.queryEnd,
        },
        contract: {
          status: "ACTIVE",
        },
      },
      include: {
        contract: {
          include: {
            user: true,
            project: true,
          },
        },
      },
    });

    for (const inst of dueInstallments) {
      try {
        const amountNum = Number(inst.amount);
        if (amountNum <= 0) continue;

        const invoiceNumber = `INV-${Date.now().toString().slice(-6)}-${Math.floor(
          100 + Math.random() * 900
        )}`;
        const itemDescription = `${
          inst.description || `Parcela ${inst.installmentNumber}`
        } (${inst.contract.project.name})`;

        const asaasCustomerId = await ensureAsaasCustomer(inst.contract.user);
        const payment = await createAsaasPayment({
          customer: asaasCustomerId,
          billingType: "UNDEFINED",
          value: amountNum,
          dueDate: inst.scheduledDate,
          description: itemDescription,
          externalReference: invoiceNumber,
        });

        const checkoutUrl =
          payment.invoiceUrl ||
          payment.bankSlipUrl ||
          `${getAppBaseUrl()}/portal/dashboard`;

        await prisma.$transaction(async (tx) => {
          const createdInvoice = await tx.invoice.create({
            data: {
              invoiceNumber,
              dueDate: inst.scheduledDate,
              totalAmount: amountNum,
              status: "PENDING",
              asaasPaymentId: payment.asaasPaymentId,
              billingType: "UNDEFINED",
              checkoutUrl,
              gatewayInvoiceUrl: checkoutUrl,
              bankSlipUrl: payment.bankSlipUrl,
              boletoBarcode: payment.boletoBarcode,
              pixQrCode: payment.pixQrCode,
              pixCopyPaste: payment.pixCopyPaste,
              userId: inst.contract.userId,
              items: {
                create: [
                  {
                    description: itemDescription,
                    amount: amountNum,
                  },
                ],
              },
            },
            select: {
              id: true,
              items: { select: { id: true } },
            },
          });

          if (createdInvoice.items[0]) {
            await tx.contractInstallment.update({
              where: { id: inst.id },
              data: {
                status: "BILLED",
                invoiceItemId: createdInvoice.items[0].id,
              },
            });
          }
        });

        // Dispara e-mail oficial da fatura emitida
        try {
          const clientName =
            inst.contract.user.fullName ||
            inst.contract.user.companyName ||
            "Cliente";
          const recipients = [inst.contract.user.email];
          if (
            inst.contract.user.secondaryEmail &&
            inst.contract.user.secondaryEmail !== inst.contract.user.email
          ) {
            recipients.push(inst.contract.user.secondaryEmail);
          }

          const emailHtml = renderInvoiceEmailHtml({
            clientName,
            invoiceNumber,
            totalAmount: amountNum,
            dueDate: formatBrDate(inst.scheduledDate),
            items: [{ description: itemDescription, amount: amountNum }],
            paymentUrl: checkoutUrl,
            bankSlipUrl: payment.bankSlipUrl,
            boletoBarcode: payment.boletoBarcode,
            pixCopyPaste: payment.pixCopyPaste || undefined,
          });

          await sendTransactionalEmail({
            from: EMAIL_FROM,
            replyTo: REPLY_TO,
            to: recipients,
            subject: `Nova Fatura Disponível: #${invoiceNumber} (R$ ${amountNum
              .toFixed(2)
              .replace(".", ",")})`,
            html: emailHtml,
          });
        } catch (mailErr) {
          console.error(
            `[Cron Lifecycle] Fatura #${invoiceNumber} gerada, mas falha no envio do e-mail:`,
            mailErr
          );
        }

        generatedInstallments++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`Erro ao gerar fatura para parcela ${inst.id}: ${msg}`);
      }
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    errors.push(`Erro ao buscar parcelas SCHEDULED: ${msg}`);
  }

  return { generatedSustainability, generatedInstallments };
}

export async function GET(req: NextRequest) {
  // 1. Validação de segurança via CRON_SECRET
  const authHeader = req.headers.get("authorization");
  if (
    !process.env.CRON_SECRET ||
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json(
      { error: "Acesso não autorizado." },
      { status: 401 }
    );
  }

  const now = new Date();
  const results = {
    generatedSustainability: 0,
    generatedInstallments: 0,
    abandoned3H: 0,
    upcoming5D: 0,
    dueToday: 0,
    overdue1D: 0,
    adminAlerts: 0,
    criticalOverdue3D: 0,
    errors: [] as string[],
  };

  try {
    // =========================================================================
    // ETAPA PRÉVIA: Geração automática de faturas no Asaas (Sustentação BOLETO + Parcelas UNDEFINED)
    // =========================================================================
    const generated = await generateUpcomingInvoices(now, results.errors);
    results.generatedSustainability = generated.generatedSustainability;
    results.generatedInstallments = generated.generatedInstallments;

    // =========================================================================
    // BUSCA 0 (Abandono recente de checkout 3h - 24h)
    // =========================================================================
    const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const abandoned3HInvoices = await prisma.invoice.findMany({
      where: {
        status: "PENDING",
        createdAt: {
          gte: twentyFourHoursAgo,
          lte: threeHoursAgo,
        },
        reminderSentAt: null,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of abandoned3HInvoices) {
      try {
        const assets = await ensureInvoiceAsaasAssets(inv);
        const clientName =
          inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);

        const emailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({
            description: i.description,
            amount: Number(i.amount),
          })),
          paymentUrl: assets.checkoutUrl,
          bankSlipUrl: assets.bankSlipUrl,
          boletoBarcode: assets.boletoBarcode,
          pixCopyPaste: assets.pixCopyPaste,
          stage: "ABANDONED_3H",
        });

        const recipients = [inv.user.email];
        if (
          inv.user.secondaryEmail &&
          inv.user.secondaryEmail !== inv.user.email
        ) {
          recipients.push(inv.user.secondaryEmail);
        }

        await sendTransactionalEmail({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject(
            "ABANDONED_3H",
            inv.invoiceNumber,
            totalAmount
          ),
          html: emailHtml,
        });

        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            reminderSentAt: new Date(),
          },
        });

        results.abandoned3H++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(
          `Erro ABANDONED_3H fatura #${inv.invoiceNumber}: ${msg}`
        );
      }
    }

    // Janelas estritas de 24h com timezone America/Sao_Paulo
    const range5D = getBrasiliaDayRange(5, now);
    const rangeToday = getBrasiliaDayRange(0, now);
    const rangeYesterday = getBrasiliaDayRange(-1, now);
    const range3DaysAgo = getBrasiliaDayRange(-3, now);

    // =========================================================================
    // BUSCA 1 (5 dias antes)
    // =========================================================================
    const upcomingInvoices = await prisma.invoice.findMany({
      where: {
        status: { in: ["PENDING"] },
        dueDate: {
          gte: range5D.queryStart,
          lte: range5D.queryEnd,
        },
        reminder5DaysSent: false,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of upcomingInvoices) {
      try {
        const assets = await ensureInvoiceAsaasAssets(inv);
        const clientName =
          inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);

        const emailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({
            description: i.description,
            amount: Number(i.amount),
          })),
          paymentUrl: assets.checkoutUrl,
          bankSlipUrl: assets.bankSlipUrl,
          boletoBarcode: assets.boletoBarcode,
          pixCopyPaste: assets.pixCopyPaste,
          stage: "UPCOMING_5D",
        });

        const recipients = [inv.user.email];
        if (
          inv.user.secondaryEmail &&
          inv.user.secondaryEmail !== inv.user.email
        ) {
          recipients.push(inv.user.secondaryEmail);
        }

        await sendTransactionalEmail({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject(
            "UPCOMING_5D",
            inv.invoiceNumber,
            totalAmount
          ),
          html: emailHtml,
        });

        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            reminderSentAt: new Date(),
            reminder5DaysSent: true,
          },
        });

        results.upcoming5D++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(
          `Erro UPCOMING_5D fatura #${inv.invoiceNumber}: ${msg}`
        );
      }
    }

    // =========================================================================
    // BUSCA 2 (Vence hoje)
    // =========================================================================
    const dueTodayInvoices = await prisma.invoice.findMany({
      where: {
        status: { in: ["PENDING"] },
        dueDate: {
          gte: rangeToday.queryStart,
          lte: rangeToday.queryEnd,
        },
        dueTodaySentAt: null,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of dueTodayInvoices) {
      try {
        const assets = await ensureInvoiceAsaasAssets(inv);
        const clientName =
          inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);

        const emailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({
            description: i.description,
            amount: Number(i.amount),
          })),
          paymentUrl: assets.checkoutUrl,
          bankSlipUrl: assets.bankSlipUrl,
          boletoBarcode: assets.boletoBarcode,
          pixCopyPaste: assets.pixCopyPaste,
          stage: "DUE_TODAY",
        });

        const recipients = [inv.user.email];
        if (
          inv.user.secondaryEmail &&
          inv.user.secondaryEmail !== inv.user.email
        ) {
          recipients.push(inv.user.secondaryEmail);
        }

        await sendTransactionalEmail({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject(
            "DUE_TODAY",
            inv.invoiceNumber,
            totalAmount
          ),
          html: emailHtml,
        });

        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            dueTodaySentAt: new Date(),
            dueDaySent: true,
          },
        });

        results.dueToday++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(
          `Erro DUE_TODAY fatura #${inv.invoiceNumber}: ${msg}`
        );
      }
    }

    // =========================================================================
    // BUSCA 3 (1 dia vencida)
    // =========================================================================
    const overdue1DInvoices = await prisma.invoice.findMany({
      where: {
        status: { in: ["PENDING", "OVERDUE"] },
        dueDate: {
          gte: rangeYesterday.queryStart,
          lte: rangeYesterday.queryEnd,
        },
        overdueSentAt: null,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of overdue1DInvoices) {
      try {
        const assets = await ensureInvoiceAsaasAssets(inv);
        const clientName =
          inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);
        const projectName =
          inv.user.projects[0]?.name ||
          inv.items[0]?.description ||
          "Plataforma Web MindSite";

        const clientEmailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({
            description: i.description,
            amount: Number(i.amount),
          })),
          paymentUrl: assets.checkoutUrl,
          bankSlipUrl: assets.bankSlipUrl,
          boletoBarcode: assets.boletoBarcode,
          pixCopyPaste: assets.pixCopyPaste,
          stage: "OVERDUE_1D",
        });

        const recipients = [inv.user.email];
        if (
          inv.user.secondaryEmail &&
          inv.user.secondaryEmail !== inv.user.email
        ) {
          recipients.push(inv.user.secondaryEmail);
        }

        await sendTransactionalEmail({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject(
            "OVERDUE_1D",
            inv.invoiceNumber,
            totalAmount
          ),
          html: clientEmailHtml,
        });

        const adminEmailHtml = renderAdminInvoiceOverdueEmailHtml({
          clientName,
          document: inv.user.document,
          projectName,
          invoiceId: inv.id,
          invoiceNumber: inv.invoiceNumber,
          totalAmount,
          dueDate: dueDateFormatted,
          daysOverdue: 1,
          clientEmail: inv.user.email,
          clientPhone: inv.user.phone,
          adminInvoiceUrl: `${getAppBaseUrl()}/admin/dashboard`,
        });

        await sendTransactionalEmail({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: ADMIN_ALERT_EMAIL,
          subject: getAdminInvoiceOverdueSubject({
            clientName,
            projectName,
            totalAmount,
          }),
          html: adminEmailHtml,
        });

        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            status: "OVERDUE",
            overdueSentAt: new Date(),
            overdue1DaySent: true,
            adminAlertSentAt: new Date(),
          },
        });

        results.overdue1D++;
        results.adminAlerts++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(
          `Erro OVERDUE_1D fatura #${inv.invoiceNumber}: ${msg}`
        );
      }
    }

    // =========================================================================
    // BUSCA 4 (3+ dias vencida)
    // =========================================================================
    const criticalOverdueInvoices = await prisma.invoice.findMany({
      where: {
        status: { in: ["OVERDUE", "PENDING"] },
        dueDate: {
          lte: range3DaysAgo.queryEnd,
        },
        criticalOverdueSentAt: null,
      },
      include: {
        user: { include: { projects: true } },
        items: true,
      },
    });

    for (const inv of criticalOverdueInvoices) {
      try {
        const assets = await ensureInvoiceAsaasAssets(inv);
        const clientName =
          inv.user.fullName || inv.user.companyName || "Cliente";
        const totalAmount = Number(inv.totalAmount);
        const dueDateFormatted = formatBrDate(inv.dueDate);

        const emailHtml = renderInvoiceReminderEmailHtml({
          clientName,
          invoiceNumber: inv.invoiceNumber,
          dueDate: dueDateFormatted,
          totalAmount,
          items: inv.items.map((i) => ({
            description: i.description,
            amount: Number(i.amount),
          })),
          paymentUrl: assets.checkoutUrl,
          bankSlipUrl: assets.bankSlipUrl,
          boletoBarcode: assets.boletoBarcode,
          pixCopyPaste: assets.pixCopyPaste,
          stage: "OVERDUE_3D",
        });

        const recipients = [inv.user.email];
        if (
          inv.user.secondaryEmail &&
          inv.user.secondaryEmail !== inv.user.email
        ) {
          recipients.push(inv.user.secondaryEmail);
        }

        await sendTransactionalEmail({
          from: EMAIL_FROM,
          replyTo: REPLY_TO,
          to: recipients,
          subject: getInvoiceReminderSubject(
            "OVERDUE_3D",
            inv.invoiceNumber,
            totalAmount
          ),
          html: emailHtml,
        });

        await prisma.invoice.update({
          where: { id: inv.id },
          data: {
            status: "OVERDUE",
            criticalOverdueSentAt: new Date(),
            critical2DaysSent: true,
          },
        });

        results.criticalOverdue3D++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        results.errors.push(
          `Erro OVERDUE_3D fatura #${inv.invoiceNumber}: ${msg}`
        );
      }
    }

    return NextResponse.json(
      {
        success: true,
        summary: results,
      },
      { status: 200 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro desconhecido";
    console.error("[Cron Invoices Lifecycle] Erro geral na execução:", message);
    return NextResponse.json(
      { error: message, details: results },
      { status: 500 }
    );
  }
}
