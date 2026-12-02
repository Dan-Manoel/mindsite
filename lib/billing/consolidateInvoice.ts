import { prisma } from "@/lib/prisma";
import { sendTransactionalEmail } from "@/lib/resend";
import {
  ensureAsaasCustomer,
  createAsaasPayment,
  type AsaasBillingType,
} from "@/lib/payment/asaas";
import { renderInvoiceEmailHtml } from "@/lib/mail/invoiceTemplate";
import { getAppBaseUrl, isDateStrictlyOverdue } from "@/lib/utils";
import type { InvoiceStatus } from "@prisma/client";

const EMAIL_FROM =
  process.env.BILLING_EMAIL_FROM ||
  "MindSite Financeiro <financeiro@mindsite.com.br>";
const REPLY_TO = "contato@mindsite.com.br";

/**
 * Normaliza o dia de vencimento mensal do cliente para o intervalo seguro [1..28].
 */
export function clampBillingDay(day: number | null | undefined): number {
  const num = Number(day);
  if (!Number.isFinite(num)) return 5;
  return Math.min(Math.max(Math.floor(num), 1), 28);
}

/**
 * Formata ano e mês (0-indexado: 0 = Jan, 11 = Dez) para competência "YYYY-MM".
 */
export function formatBillingMonth(year: number, monthIndex0: number): string {
  const normalized = new Date(Date.UTC(year, monthIndex0, 15, 12, 0, 0));
  const y = normalized.getUTCFullYear();
  const m = normalized.getUTCMonth() + 1;
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}`;
}

/**
 * Converte competência "YYYY-MM" + dia fixo de vencimento (1..28) em Date fixado ao meio-dia UTC (zero UTC drift).
 */
export function getBillingDateForMonth(
  billingMonth: string,
  billingDay: number
): Date {
  const [yearStr, monthStr] = billingMonth.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const safeDay = clampBillingDay(billingDay);

  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    const nowMonth = getBillingMonthFromDate(new Date());
    const [ny, nm] = nowMonth.split("-").map(Number);
    return new Date(Date.UTC(ny, nm - 1, safeDay, 12, 0, 0));
  }

  return new Date(Date.UTC(year, month - 1, safeDay, 12, 0, 0));
}

/**
 * Extrai competência "YYYY-MM" de uma Date estritamente no fuso America/Sao_Paulo.
 */
export function getBillingMonthFromDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const safeDate = isNaN(d.getTime()) ? new Date() : d;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(safeDate);

  const year = parts.find((p) => p.type === "year")?.value || "2026";
  const month = parts.find((p) => p.type === "month")?.value || "01";
  return `${year}-${month}`;
}

/**
 * Soma ou subtrai meses de uma competência "YYYY-MM".
 */
export function addMonthsToBillingMonth(
  billingMonth: string,
  offsetMonths: number
): string {
  const [yearStr, monthStr] = billingMonth.split("-");
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  if (!Number.isFinite(year) || !Number.isFinite(month)) {
    return getBillingMonthFromDate(new Date());
  }
  return formatBillingMonth(year, month - 1 + offsetMonths);
}

/**
 * Retorna a diferença em meses (toMonth - fromMonth).
 */
export function diffBillingMonths(fromMonth: string, toMonth: string): number {
  const [fy, fm] = fromMonth.split("-").map(Number);
  const [ty, tm] = toMonth.split("-").map(Number);
  if (!Number.isFinite(fy) || !Number.isFinite(fm) || !Number.isFinite(ty) || !Number.isFinite(tm)) {
    return 0;
  }
  return (ty - fy) * 12 + (tm - fm);
}

/**
 * Formata "YYYY-MM" para rótulo brasileiro "MM/YYYY".
 */
export function formatBillingMonthBr(billingMonth: string): string {
  const [y, m] = billingMonth.split("-");
  if (!y || !m) return billingMonth;
  return `${m}/${y}`;
}

/**
 * Remove travessões de descrições visíveis ao cliente e normaliza espaços.
 */
function sanitizeDescription(raw: string): string {
  return raw.replace(/\s*[—–]\s*/g, " - ").replace(/\s+/g, " ").trim();
}

export interface ConsolidatedCycleItem {
  type: "SUSTAINABILITY" | "INSTALLMENT" | "PENDING_CHARGE";
  description: string;
  amount: number;
  contractId?: string;
  installmentId?: string;
  pendingChargeId?: string;
  projectName?: string | null;
}

export interface ClientCyclePreviewResult {
  billingMonth: string;
  dueDate: Date;
  billingDay: number;
  totalAmount: number;
  items: ConsolidatedCycleItem[];
}

/**
 * Coleta os 3 grupos elegíveis para compor a fatura consolidada de um cliente em `targetBillingMonth`:
 * 1) Contratos SUSTAINABILITY ativos com totalAmount > 0 e startDate (YYYY-MM) <= targetBillingMonth
 * 2) Parcelas ContractInstallment SCHEDULED sem invoiceItemId de contratos ACTIVE com competência <= targetBillingMonth
 * 3) Lançamentos PendingCharge PENDING sem invoiceItemId com billingMonth == null ou <= targetBillingMonth
 */
async function collectEligibleItemsForMonth(
  userId: string,
  targetBillingMonth: string
): Promise<ConsolidatedCycleItem[]> {
  const monthLabel = formatBillingMonthBr(targetBillingMonth);

  const [sustContracts, scheduledInstallments, pendingCharges] = await Promise.all([
    prisma.contract.findMany({
      where: {
        userId,
        contractType: "SUSTAINABILITY",
        status: "ACTIVE",
        totalAmount: { gt: 0 },
      },
      include: {
        project: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.contractInstallment.findMany({
      where: {
        status: "SCHEDULED",
        invoiceItemId: null,
        contract: {
          userId,
          status: "ACTIVE",
        },
      },
      include: {
        contract: {
          select: {
            id: true,
            title: true,
            project: { select: { id: true, name: true } },
          },
        },
      },
      orderBy: [{ scheduledDate: "asc" }, { installmentNumber: "asc" }],
    }),
    prisma.pendingCharge.findMany({
      where: {
        userId,
        status: "PENDING",
        invoiceItemId: null,
      },
      include: {
        project: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const items: ConsolidatedCycleItem[] = [];

  // 1. Contratos de Sustentação Mensal
  for (const contract of sustContracts) {
    const startMonth = getBillingMonthFromDate(contract.startDate);
    if (startMonth > targetBillingMonth) continue;

    const amount = Number(contract.totalAmount);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const baseTitle = sanitizeDescription(
      contract.title || `Sustentação Mensal (${contract.project.name})`
    );
    items.push({
      type: "SUSTAINABILITY",
      description: `${baseTitle} (${monthLabel})`,
      amount: Number(amount.toFixed(2)),
      contractId: contract.id,
      projectName: contract.project.name,
    });
  }

  // 2. Parcelas de Contrato elegíveis (competência <= targetBillingMonth)
  for (const inst of scheduledInstallments) {
    const instMonth = inst.billingMonth || getBillingMonthFromDate(inst.scheduledDate);
    if (instMonth > targetBillingMonth) continue;

    const amount = Number(inst.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const instLabel = sanitizeDescription(
      inst.description || `Parcela ${inst.installmentNumber}`
    );
    const projectName = inst.contract.project?.name || "Projeto";
    items.push({
      type: "INSTALLMENT",
      description: `${instLabel} (${projectName})`,
      amount: Number(amount.toFixed(2)),
      contractId: inst.contractId,
      installmentId: inst.id,
      projectName,
    });
  }

  // 3. Lançamentos Avulsos Pendentes (billingMonth == null ou <= targetBillingMonth)
  for (const pc of pendingCharges) {
    if (pc.billingMonth && pc.billingMonth > targetBillingMonth) continue;

    const amount = Number(pc.amount);
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const cleanDesc = sanitizeDescription(pc.description);
    const descWithProject = pc.project?.name
      ? `${cleanDesc} (${pc.project.name})`
      : cleanDesc;

    items.push({
      type: "PENDING_CHARGE",
      description: descWithProject,
      amount: Number(amount.toFixed(2)),
      pendingChargeId: pc.id,
      projectName: pc.project?.name || null,
    });
  }

  return items;
}

/**
 * Calcula a prévia da próxima fatura mensal ainda não fechada para um cliente.
 * Se a fatura do mês atual já foi emitida (não cancelada/estornada), avança automaticamente para o próximo mês aberto.
 */
export async function getClientNextCyclePreview(
  userId: string,
  targetBillingMonth?: string
): Promise<ClientCyclePreviewResult> {
  const [user, existingMonthlyInvoices] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { billingDay: true },
    }),
    prisma.invoice.findMany({
      where: {
        userId,
        isStandalone: false,
        billingMonth: { not: null },
        status: { notIn: ["CANCELLED", "REFUNDED"] },
      },
      select: { billingMonth: true },
    }),
  ]);

  const billingDay = clampBillingDay(user?.billingDay);
  const closedMonths = new Set(
    existingMonthlyInvoices
      .map((inv) => inv.billingMonth)
      .filter((m): m is string => Boolean(m))
  );

  let resolvedMonth = targetBillingMonth || getBillingMonthFromDate(new Date());

  if (!targetBillingMonth) {
    let guard = 0;
    while (closedMonths.has(resolvedMonth) && guard < 24) {
      resolvedMonth = addMonthsToBillingMonth(resolvedMonth, 1);
      guard++;
    }
  }

  const items = await collectEligibleItemsForMonth(userId, resolvedMonth);
  const totalAmount = Number(
    items.reduce((sum, item) => sum + item.amount, 0).toFixed(2)
  );
  const dueDate = getBillingDateForMonth(resolvedMonth, billingDay);

  return {
    billingMonth: resolvedMonth,
    dueDate,
    billingDay,
    totalAmount,
    items,
  };
}

export type CloseMonthlyInvoiceResult =
  | {
      skipped: true;
      reason: "ALREADY_EXISTS" | "NO_ITEMS" | "USER_NOT_FOUND";
      invoiceId?: string;
      invoiceNumber?: string;
    }
  | {
      skipped: false;
      invoiceId: string;
      invoiceNumber: string;
      billingMonth: string;
      dueDate: Date;
      totalAmount: number;
      itemsCount: number;
      items: ConsolidatedCycleItem[];
      emailSent: boolean;
    };

/**
 * Fecha e emite a fatura mensal única consolidada do cliente para a competência informada ("YYYY-MM").
 * Garante trava absoluta de unicidade (1 fatura mensal consolidada por cliente/competência),
 * gera 1 única cobrança BOLETO no Asaas (DDA + Boleto + Pix + Cartão) e dispara 1 único e-mail.
 */
export async function closeMonthlyInvoiceForClient(params: {
  userId: string;
  billingMonth: string;
  sendEmail?: boolean;
}): Promise<CloseMonthlyInvoiceResult> {
  const { userId, billingMonth } = params;
  const shouldSendEmail = params.sendEmail !== false;

  // 1. Trava absoluta de unicidade por (userId, billingMonth, isStandalone: false)
  const existing = await prisma.invoice.findFirst({
    where: {
      userId,
      billingMonth,
      isStandalone: false,
      status: { notIn: ["CANCELLED", "REFUNDED"] },
    },
    select: { id: true, invoiceNumber: true },
  });

  if (existing) {
    return {
      skipped: true,
      reason: "ALREADY_EXISTS",
      invoiceId: existing.id,
      invoiceNumber: existing.invoiceNumber,
    };
  }

  // 2. Carrega dados do cliente
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      secondaryEmail: true,
      fullName: true,
      companyName: true,
      phone: true,
      document: true,
      postalCode: true,
      addressNumber: true,
      asaasCustomerId: true,
      billingDay: true,
    },
  });

  if (!user) {
    return { skipped: true, reason: "USER_NOT_FOUND" };
  }

  // 3. Coleta os 3 grupos de itens elegíveis para o mês
  const items = await collectEligibleItemsForMonth(userId, billingMonth);
  const totalAmount = Number(
    items.reduce((sum, item) => sum + item.amount, 0).toFixed(2)
  );

  if (items.length === 0 || totalAmount < 5) {
    return { skipped: true, reason: "NO_ITEMS" };
  }

  // 4. Calcula vencimento fixo do cliente e gera 1 única cobrança BOLETO no Asaas
  const billingDay = clampBillingDay(user.billingDay);
  const dueDate = getBillingDateForMonth(billingMonth, billingDay);
  const monthLabel = formatBillingMonthBr(billingMonth);
  const invoiceNumber = `INV-${billingMonth.replace("-", "")}-${Math.floor(
    1000 + Math.random() * 9000
  )}`;

  const summarizedDescription = sanitizeDescription(
    `Fatura ${monthLabel}: ${items.map((it) => it.description).join(" | ")}`
  ).slice(0, 250);

  const asaasCustomerId = await ensureAsaasCustomer(user);
  const billingType: AsaasBillingType = "BOLETO";

  const asaasPayment = await createAsaasPayment({
    customer: asaasCustomerId,
    billingType,
    value: totalAmount,
    dueDate,
    description: summarizedDescription,
    externalReference: invoiceNumber,
  });

  const portalPaymentUrl = `${getAppBaseUrl()}/portal/dashboard?aba=faturas`;
  const initialStatus: InvoiceStatus = isDateStrictlyOverdue(dueDate)
    ? "OVERDUE"
    : "PENDING";
  const msUntilDue = dueDate.getTime() - Date.now();
  const isWithin5DaysOfDue = msUntilDue <= 5.5 * 24 * 60 * 60 * 1000;

  // 5. Persiste tudo em uma única transação atômica
  const createdInvoice = await prisma.$transaction(
    async (tx) => {
      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          billingMonth,
          isStandalone: false,
          dueDate,
          totalAmount,
          status: initialStatus,
          paymentMethod: "BOLETO",
          asaasPaymentId: asaasPayment.asaasPaymentId,
          billingType,
          checkoutUrl: portalPaymentUrl,
          gatewayInvoiceUrl: portalPaymentUrl,
          bankSlipUrl: asaasPayment.bankSlipUrl,
          boletoBarcode: asaasPayment.boletoBarcode,
          pixQrCode: asaasPayment.pixQrCode,
          pixCopyPaste: asaasPayment.pixCopyPaste,
          reminder5DaysSent: shouldSendEmail && isWithin5DaysOfDue,
          reminderSentAt: shouldSendEmail ? new Date() : null,
          userId: user.id,
          items: {
            create: items.map((it) => ({
              description: it.description,
              amount: it.amount,
            })),
          },
        },
        select: {
          id: true,
          invoiceNumber: true,
          items: {
            select: {
              id: true,
            },
          },
        },
      });

      for (let idx = 0; idx < items.length; idx++) {
        const item = items[idx];
        const createdItem = invoice.items[idx];
        if (!createdItem) continue;

        if (item.type === "INSTALLMENT" && item.installmentId) {
          await tx.contractInstallment.update({
            where: { id: item.installmentId },
            data: {
              status: "BILLED",
              invoiceItemId: createdItem.id,
            },
          });
        } else if (item.type === "PENDING_CHARGE" && item.pendingChargeId) {
          await tx.pendingCharge.update({
            where: { id: item.pendingChargeId },
            data: {
              status: "BILLED",
              billingMonth,
              invoiceItemId: createdItem.id,
            },
          });
        }
      }

      return invoice;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  // 6. Dispara 1 único e-mail consolidado (se habilitado)
  let emailSent = false;
  if (shouldSendEmail && user.email) {
    try {
      const clientName = user.fullName || user.companyName || "Cliente";
      const recipients = [user.email];
      if (user.secondaryEmail && user.secondaryEmail !== user.email) {
        recipients.push(user.secondaryEmail);
      }

      const dueDateFormatted = new Intl.DateTimeFormat("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(dueDate);

      const emailHtml = renderInvoiceEmailHtml({
        clientName,
        invoiceNumber,
        totalAmount,
        dueDate: dueDateFormatted,
        items: items.map((it) => ({
          description: it.description,
          amount: it.amount,
        })),
        paymentUrl: portalPaymentUrl,
        bankSlipUrl: asaasPayment.bankSlipUrl,
        boletoBarcode: asaasPayment.boletoBarcode,
        pixCopyPaste: asaasPayment.pixCopyPaste || undefined,
      });

      await sendTransactionalEmail({
        from: EMAIL_FROM,
        replyTo: REPLY_TO,
        to: recipients,
        subject: `Nova Fatura Disponível: #${invoiceNumber} (R$ ${totalAmount
          .toFixed(2)
          .replace(".", ",")})`,
        html: emailHtml,
      });

      emailSent = true;
    } catch (mailErr) {
      console.error(
        `[ConsolidateInvoice] Fatura #${invoiceNumber} criada, mas erro ao enviar e-mail:`,
        mailErr
      );
    }
  }

  return {
    skipped: false,
    invoiceId: createdInvoice.id,
    invoiceNumber: createdInvoice.invoiceNumber,
    billingMonth,
    dueDate,
    totalAmount,
    itemsCount: items.length,
    items,
    emailSent,
  };
}
