"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { TicketCategory, InvoiceStatus, PaymentMethod } from "@prisma/client";
import { revalidatePath } from "next/cache";
import {
  ensureAsaasCustomer,
  createAsaasPayment,
  fetchAsaasPaymentBillingDetails,
  getAsaasPaymentStatus,
  payAsaasPaymentWithCreditCard,
} from "@/lib/payment/asaas";
import { createAdminClient, supabaseAdmin } from "@/lib/supabase/admin";
import { logAudit } from "@/lib/audit";
import { sendTransactionalEmail } from "@/lib/resend";
import { getAutentiqueDocument } from "@/lib/integrations/autentique";
import { isDateStrictlyOverdue, isDateDueToday, getAppBaseUrl } from "@/lib/utils";
import {
  clampBillingDay,
  getBillingMonthFromDate,
  getClientNextCyclePreview,
} from "@/lib/billing/consolidateInvoice";

export interface TransparentCheckoutData {
  invoiceId: string;
  invoiceNumber: string;
  totalAmount: number;
  dueDate: string;
  status: string;
  items: Array<{ id: string; description: string; amount: number }>;
  pixQrCode: string | null;
  pixCopyPaste: string | null;
  boletoBarcode: string | null;
  bankSlipUrl: string | null;
  clientBillingInfo: {
    postalCode: string | null;
    addressNumber: string | null;
  };
}

function mapAsaasBillingToMethod(billingType?: string | null): PaymentMethod {
  const normalized = (billingType || "").toUpperCase();
  if (normalized === "BOLETO") return PaymentMethod.BOLETO;
  if (normalized === "CREDIT_CARD" || normalized === "DEBIT_CARD") {
    return PaymentMethod.CREDIT_CARD;
  }
  return PaymentMethod.PIX;
}

function formatPaymentMethodName(method: PaymentMethod): string {
  if (method === PaymentMethod.CREDIT_CARD) return "Cartão de Crédito";
  if (method === PaymentMethod.BOLETO) return "Boleto Registrado";
  if (method === PaymentMethod.MANUAL_TRANSFER) return "Transferência Bancária";
  return "Pix";
}

async function settleInvoiceAtomically(params: {
  invoiceId: string;
  paymentMethod: PaymentMethod;
  billingType?: string | null;
  receiptUrl?: string | null;
  paidAt?: Date;
  source: string;
  extraDetails?: Record<string, unknown>;
}) {
  const safePaidAt =
    params.paidAt && !isNaN(params.paidAt.getTime()) ? params.paidAt : new Date();

  const txResult = await prisma.$transaction(async (tx) => {
    const invoice = await tx.invoice.findUnique({
      where: { id: params.invoiceId },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            fullName: true,
            companyName: true,
          },
        },
        items: {
          include: {
            installment: true,
          },
        },
      },
    });

    if (!invoice) {
      return { settledNow: false as const, invoice: null };
    }

    if (invoice.status === "PAID") {
      return { settledNow: false as const, invoice };
    }

    const finalReceiptUrl = params.receiptUrl || invoice.receiptUrl || null;

    await tx.invoice.update({
      where: { id: invoice.id },
      data: {
        status: "PAID",
        paidAt: safePaidAt,
        paymentMethod: params.paymentMethod,
        billingType: params.billingType || invoice.billingType,
        receiptUrl: finalReceiptUrl,
      },
    });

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

    for (const item of invoice.items) {
      if (item.installment?.contractId && item.installment.status !== "PAID") {
        await tx.contract.update({
          where: { id: item.installment.contractId },
          data: { paidAmount: { increment: item.amount } },
        });
      }
    }

    await tx.auditLog.create({
      data: {
        userId: invoice.userId,
        action: "PAYMENT_CONFIRMED",
        details: {
          provider: "ASAAS",
          source: params.source,
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          asaasPaymentId: invoice.asaasPaymentId,
          billingType: params.billingType || invoice.billingType || null,
          paymentMethod: params.paymentMethod,
          paidAmountBrl: Number(invoice.totalAmount),
          ...(params.extraDetails || {}),
          timestamp: new Date().toISOString(),
        },
      },
    });

    return {
      settledNow: true as const,
      invoice,
      finalReceiptUrl,
    };
  });

  if (txResult.settledNow && txResult.invoice) {
    const inv = txResult.invoice;

    try {
      revalidatePath("/portal/dashboard");
      revalidatePath("/admin/dashboard");
      revalidatePath("/admin/clients");
      revalidatePath(`/admin/clients/${inv.userId}/edit`);
    } catch {
      // ignora erro de revalidação
    }

    if (inv.user?.email) {
      try {
        const valorExibicao = Number(inv.totalAmount).toFixed(2).replace(".", ",");
        const metodoLabel = formatPaymentMethodName(params.paymentMethod);
        const portalUrl = `${getAppBaseUrl()}/portal/dashboard?aba=faturas`;

        await sendTransactionalEmail({
          from: "MindSite Financeiro <financeiro@mindsite.com.br>",
          to: inv.user.email,
          bcc: ["contato@mindsite.com.br", "financeiro@mindsite.com.br"],
          subject: `Confirmação de Pagamento: Fatura #${inv.invoiceNumber}`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: auto; padding: 28px; border: 1px solid #e5e5e5; border-radius: 8px; background-color: #ffffff;">
              <div style="margin-bottom: 20px;">
                <span style="display: inline-block; padding: 4px 10px; background-color: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.3); border-radius: 4px; font-family: monospace; font-size: 11px; text-transform: uppercase; color: #10b981; font-weight: 700;">
                  [ PAGAMENTO CONFIRMADO ]
                </span>
              </div>
              <h2 style="color: #002bba; margin: 0 0 12px 0; font-size: 20px;">Pagamento Liquidado com Sucesso!</h2>
              <p style="color: #4b5563; line-height: 1.6; font-size: 14px;">Olá, <strong>${inv.user.fullName || inv.user.companyName || "Cliente"}</strong>.</p>
              <p style="color: #4b5563; line-height: 1.6; font-size: 14px;">Confirmamos o recebimento e a liquidação da sua fatura <strong>#${inv.invoiceNumber}</strong>.</p>
              <div style="background-color: #f9f7f7; border: 1px solid #e5e5e5; border-radius: 6px; padding: 16px; margin: 20px 0;">
                <p style="margin: 0 0 8px 0; font-size: 13px; color: #0f0f0f;"><strong>Valor Liquidado:</strong> R$ ${valorExibicao}</p>
                <p style="margin: 0 0 8px 0; font-size: 13px; color: #0f0f0f;"><strong>Método de Pagamento:</strong> ${metodoLabel}</p>
                <p style="margin: 0; font-size: 13px; color: #0f0f0f;"><strong>Data:</strong> ${safePaidAt.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</p>
              </div>
              <p style="margin: 24px 0;">
                <a href="${portalUrl}" target="_blank" rel="noopener noreferrer" style="background:#002bba; color:#ffffff; padding:12px 20px; text-decoration:none; border-radius:6px; font-weight:700; font-size:13px; display:inline-block;">Acessar Portal MindSite →</a>
              </p>
              <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 24px 0;" />
              <p style="font-size: 11px; color: #6b7280; margin: 0;">MindSite Agência Digital · CNPJ 19.725.535/0001-58 · Suporte: contato@mindsite.com.br</p>
            </div>
          `,
        });
      } catch (mailErr) {
        console.error("[Portal Payment Receipt] Falha ao enviar recibo por e-mail:", mailErr);
      }
    }
  }

  return txResult;
}

export async function getClientDashboardData() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Não autenticado.");
  }

  const isFirstLogin = !!user.user_metadata?.first_login;

  const userSelect = {
    id: true,
    fullName: true,
    email: true,
    secondaryEmail: true,
    phone: true,
    document: true,
    address: true,
    postalCode: true,
    addressNumber: true,
    avatarUrl: true,
    companyName: true,
    billingDay: true,
    autentiqueDocId: true,
  } as const;

  const projectSelect = {
    id: true,
    name: true,
    domain: true,
    description: true,
    contracts: {
      where: { status: "ACTIVE" as const },
      select: {
        id: true,
        contractType: true,
        status: true,
        totalAmount: true,
        autentiqueDocId: true,
        installments: {
          orderBy: { scheduledDate: "asc" as const },
          take: 20,
          select: {
            id: true,
            installmentNumber: true,
            amount: true,
            scheduledDate: true,
            billingMonth: true,
            status: true,
            description: true,
            invoiceItemId: true,
          },
        },
      },
    },
  } as const;

  const ticketSelect = {
    id: true,
    ticketNumber: true,
    title: true,
    description: true,
    category: true,
    status: true,
    slaHours: true,
    slaDueAt: true,
    slaPausedAt: true,
    reopenReason: true,
    createdAt: true,
    project: {
      select: {
        name: true,
      },
    },
    attachments: {
      select: {
        id: true,
        fileName: true,
        fileUrl: true,
      },
    },
    comments: {
      orderBy: { createdAt: "asc" as const },
      select: {
        id: true,
        message: true,
        authorName: true,
        isAdmin: true,
        attachments: true,
        createdAt: true,
      },
    },
  } as const;

  const invoiceSelect = {
    id: true,
    invoiceNumber: true,
    billingMonth: true,
    isStandalone: true,
    dueDate: true,
    totalAmount: true,
    status: true,
    paidAt: true,
    receiptUrl: true,
    asaasPaymentId: true,
    billingType: true,
    checkoutUrl: true,
    gatewayInvoiceUrl: true,
    bankSlipUrl: true,
    boletoBarcode: true,
    pixCopyPaste: true,
    pixQrCode: true,
    items: {
      select: {
        id: true,
        description: true,
        amount: true,
      },
    },
  } as const;

  // 1. Busca concorrente cirúrgica (sem duplicidade e com tratamento de erro granular)
  const [initialClientRecord, initialProjects, tickets, initialInvoices, nextCyclePreview] =
    await Promise.all([
      prisma.user
        .findUnique({
          where: { id: user.id },
          select: userSelect,
        })
        .catch((err) => {
          console.error("[Portal Error] Falha ao buscar user:", err);
          return null;
        }),
      prisma.project
        .findMany({
          where: { userId: user.id, isActive: true },
          select: projectSelect,
        })
        .catch((err) => {
          console.error("[Portal Error] Falha ao buscar projects:", err);
          return [];
        }),
      prisma.ticket
        .findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 50,
          select: ticketSelect,
        })
        .catch((err) => {
          console.error("[Portal Error] Falha ao buscar tickets:", err);
          return [];
        }),
      prisma.invoice
        .findMany({
          where: {
            userId: user.id,
            status: { in: ["PENDING", "OVERDUE", "PAID", "REFUNDED", "CANCELLED"] },
          },
          orderBy: { dueDate: "desc" },
          take: 30,
          select: invoiceSelect,
        })
        .catch((err) => {
          console.error("[Portal Error] Falha ao buscar invoices:", err);
          return [];
        }),
      getClientNextCyclePreview(user.id).catch((err) => {
        console.error("[Portal Error] Falha ao calcular prévia do próximo ciclo:", err);
        return null;
      }),
    ]);

  const allTicketMetrics = tickets;

  // Fallback estritamente em memória (NUNCA executa prisma.user.create em caso de falha de leitura para evitar erro P2002)
  const clientRecord = initialClientRecord ?? {
    id: user.id,
    fullName: (user.user_metadata?.full_name as string) || user.email?.split("@")[0] || "Cliente",
    email: user.email || "",
    secondaryEmail: null,
    phone: null,
    document: null,
    address: null,
    postalCode: null,
    addressNumber: null,
    avatarUrl: null,
    companyName: null,
    billingDay: 5,
    autentiqueDocId: null,
  };
  const projects = initialProjects;
  const invoices = initialInvoices;

  const client = {
    ...clientRecord,
    projects,
    tickets,
    invoices,
  };

  const now = new Date();

  // Consolidação de todas as parcelas dos contratos ativos
  const allInstallments = client.projects.flatMap((p) =>
    p.contracts.flatMap((c) =>
      c.installments.map((inst) => ({
        id: inst.id,
        installmentNumber: inst.installmentNumber,
        amount: Number(inst.amount),
        scheduledDate: inst.scheduledDate,
        billingMonth: inst.billingMonth || getBillingMonthFromDate(inst.scheduledDate),
        status: inst.status,
        description: inst.description || "Parcela",
        projectName: p.name,
        invoiceItemId: inst.invoiceItemId,
      }))
    )
  );

  // 1. Faturas estritamente em atraso (vencimento anterior ao dia civil de hoje em Brasília)
  const overdueInvoices = client.invoices.filter(
    (inv) =>
      (inv.status === "OVERDUE" || inv.status === "PENDING") &&
      isDateStrictlyOverdue(inv.dueDate)
  );

  // 2. Parcelas agendadas com vencimento estritamente expirado (anterior a hoje em Brasília)
  const overdueScheduledInstallments = allInstallments.filter(
    (inst) => inst.status === "SCHEDULED" && isDateStrictlyOverdue(inst.scheduledDate)
  );

  const isOverdue = overdueInvoices.length > 0 || overdueScheduledInstallments.length > 0;

  const overdueInvoicesAmount = overdueInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);
  const overdueInstallmentsAmount = overdueScheduledInstallments.reduce((sum, inst) => sum + inst.amount, 0);
  const totalOverdueAmount = overdueInvoicesAmount + overdueInstallmentsAmount;

  // Faturas pendentes vigentes (vencimento hoje ou futuro em Brasília)
  const pendingInvoices = client.invoices.filter(
    (inv) =>
      (inv.status === "PENDING" || inv.status === "OVERDUE") &&
      !isDateStrictlyOverdue(inv.dueDate)
  );

  // Fatura ativa em aberto: a em atraso mais antiga, ou a pendente futura mais próxima.
  // Se não houver fatura aberta, activeInvoice será null (NUNCA fallback para faturas pagas)
  const openInvoice = overdueInvoices[0] || pendingInvoices[0] || null;

  // Verificação estrita de liquidação de faturas e parcelas até a data corrente (passadas ou vencendo hoje)
  const hasUnsettledPastOrCurrent =
    client.invoices.some(
      (inv) =>
        (inv.status === "PENDING" || inv.status === "OVERDUE") &&
        (isDateStrictlyOverdue(inv.dueDate) || isDateDueToday(inv.dueDate))
    ) ||
    allInstallments.some(
      (inst) =>
        (inst.status === "SCHEDULED" || inst.status === "BILLED") &&
        (isDateStrictlyOverdue(inst.scheduledDate) || isDateDueToday(inst.scheduledDate))
    );

  const hasAnyTransactions = client.invoices.length > 0 || allInstallments.length > 0;
  const allPaid = hasAnyTransactions && !hasUnsettledPastOrCurrent && !isOverdue;

  // 2. Estatísticas de Chamados (baseadas na projeção enxuta allTicketMetrics)
  const openTickets = allTicketMetrics.filter((t) => t.status === "OPEN" || t.status === "IN_PROGRESS").length;
  const waitingTickets = allTicketMetrics.filter((t) => t.status === "WAITING_CLIENT").length;
  const resolvedTickets = allTicketMetrics.filter((t) => t.status === "RESOLVED").length;
  const overdueTickets = allTicketMetrics.filter(
    (t) => t.status !== "RESOLVED" && t.status !== "CANCELLED" && new Date(t.slaDueAt) < now
  ).length;

  // 4. Detalhes do Plano de Sustentação & Consumo
  let planName = "Sem Sustentação";
  let monthlyQuota = 0;
  let emailBoxes = "0 caixas";
  let features = "Sem chamados inclusos";
  let slaHoursLabel = "Sem SLA";
  let monthlyPrice = 0;

  const sustContract = client.projects
    .flatMap((p) => p.contracts)
    .find((c) => c.contractType === "SUSTAINABILITY" && c.status === "ACTIVE");

  if (sustContract) {
    const val = Number(sustContract.totalAmount);
    monthlyPrice = val;
    if (val === 100) {
      planName = "Essential";
      monthlyQuota = 5;
      emailBoxes = "5 caixas de e-mail";
      features = "5 e-mails, 5 chamados básicos (SLA 24h)";
      slaHoursLabel = "24h";
    } else if (val === 300) {
      planName = "Development";
      monthlyQuota = 12;
      emailBoxes = "15 caixas de e-mail";
      features = "15 e-mails, 10 chamados básicos e 2 intermediários (SLA 24h a 72h)";
      slaHoursLabel = "24h a 72h";
    } else if (val === 700) {
      planName = "Advanced";
      monthlyQuota = 30;
      emailBoxes = "30+ caixas de e-mail";
      features = "30+ e-mails, 25 chamados básicos, 5 intermediários e 1 landing page inclusa (SLA 7 dias)";
      slaHoursLabel = "7 dias";
    } else {
      planName = "Personalizado";
      monthlyQuota = 10;
      emailBoxes = "Caixas personalizadas";
      features = "Suporte sob demanda conforme escopo";
      slaHoursLabel = "Conforme contrato";
    }
  }

  // Verifica se a mensalidade de sustentação do mês vigente já está faturada
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
  const hasBilledSustainabilityThisMonth = client.invoices.some((inv) => {
    const invDate = new Date(inv.dueDate);
    const inCurrentMonth = invDate >= startOfMonth && invDate <= endOfMonth;
    const hasSustItem = inv.items.some((item) =>
      item.description.toLowerCase().includes("sustenta")
    );
    return (inCurrentMonth && hasSustItem) || ((inv.status === "PENDING" || inv.status === "OVERDUE") && hasSustItem);
  });

  const unbilledSustainability =
    sustContract && Number(sustContract.totalAmount) > 0 && !hasBilledSustainabilityThisMonth
      ? {
          contractId: sustContract.id,
          planName,
          description: `Sustentação Mensal ${planName} (${now.toLocaleDateString("pt-BR", { month: "2-digit", year: "numeric" })})`,
          amount: Number(sustContract.totalAmount),
          dueDate: new Date(now.getFullYear(), now.getMonth(), Math.max(now.getDate(), 10)).toISOString(),
        }
      : null;

  const ticketsConsumedThisMonth = allTicketMetrics.filter(
    (t) => new Date(t.createdAt) >= startOfMonth
  ).length;

  let totalPendingSetupBalance = 0;
  client.projects.forEach((p) => {
    p.contracts.forEach((c) => {
      if (c.contractType === "PROJECT_DEV") {
        c.installments.forEach((inst) => {
          if (inst.status !== "PAID" && inst.status !== "CANCELLED") {
            totalPendingSetupBalance += Number(inst.amount);
          }
        });
      }
    });
  });

  const docId =
    client.autentiqueDocId ||
    client.projects.flatMap((p) => p.contracts).find((c) => c.autentiqueDocId)?.autentiqueDocId ||
    null;

  let autentiqueContract: {
    docId: string | null;
    name: string;
    signed: boolean;
    signUrl: string | null;
    downloadUrl: string | null;
  } | null = null;

  if (docId) {
    const autoDoc = await getAutentiqueDocument(docId, {
      clientEmail: client.email,
    });
    autentiqueContract = {
      docId,
      name: autoDoc?.name || "Termo de Sustentação e Prestação de Serviços Digitais",
      signed: autoDoc?.signed ?? false,
      signUrl: autoDoc?.signUrl || null,
      downloadUrl: autoDoc?.downloadUrl || null,
    };
  }

  const allOpenInvoices = [...overdueInvoices, ...pendingInvoices].sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  );

  return {
    isFirstLogin,
    client: {
      id: client.id,
      fullName: client.fullName,
      email: client.email,
      secondaryEmail: client.secondaryEmail,
      phone: client.phone,
      document: client.document,
      address: client.address,
      postalCode: client.postalCode,
      addressNumber: client.addressNumber,
      avatarUrl: client.avatarUrl,
      companyName: client.companyName,
      billingDay: clampBillingDay(client.billingDay),
      activeProject: client.projects[0]
        ? {
          id: client.projects[0].id,
          name: client.projects[0].name,
          domain: client.projects[0].domain,
          description: client.projects[0].description,
        }
        : null,
    },
    autentiqueContract,
    sustainability: {
      planName,
      monthlyPrice,
      monthlyQuota,
      emailBoxes,
      features,
      slaHoursLabel,
      ticketsConsumedThisMonth,
    },
    totalPendingSetupBalance,
    stats: {
      openTickets,
      waitingTickets,
      resolvedTickets,
      overdueTickets,
    },
    tickets: client.tickets.map((t) => ({
      id: t.id,
      ticketNumber: t.ticketNumber,
      title: t.title,
      description: t.description,
      category: t.category,
      status: t.status,
      slaHours: t.slaHours,
      slaDueAt: t.slaDueAt.toISOString(),
      slaPausedAt: t.slaPausedAt ? t.slaPausedAt.toISOString() : null,
      reopenReason: t.reopenReason || null,
      createdAt: t.createdAt.toISOString(),
      isOverdue: t.status !== "RESOLVED" && t.status !== "CANCELLED" && new Date(t.slaDueAt) < now,
      projectName: t.project.name,
      attachments: t.attachments.map((a) => ({
        id: a.id,
        fileName: a.fileName,
        fileUrl: a.fileUrl,
      })),
      comments: (t.comments || []).map((c) => ({
        id: c.id,
        message: c.message,
        authorName: c.authorName,
        isAdmin: c.isAdmin,
        attachments: c.attachments || [],
        createdAt: c.createdAt.toISOString(),
      })),
    })),
    activeInvoice: openInvoice
      ? {
          id: openInvoice.id,
          invoiceNumber: openInvoice.invoiceNumber,
          billingMonth: openInvoice.billingMonth || null,
          isStandalone: openInvoice.isStandalone,
          dueDate: openInvoice.dueDate.toISOString(),
          totalAmount: Number(openInvoice.totalAmount),
          pixCopyPaste: openInvoice.pixCopyPaste,
          pixQrCode: openInvoice.pixQrCode,
          checkoutUrl: openInvoice.checkoutUrl || openInvoice.gatewayInvoiceUrl,
          gatewayInvoiceUrl: openInvoice.checkoutUrl || openInvoice.gatewayInvoiceUrl,
          bankSlipUrl: openInvoice.bankSlipUrl || null,
          boletoBarcode: openInvoice.boletoBarcode || null,
          billingType: openInvoice.billingType || null,
          status: isDateStrictlyOverdue(openInvoice.dueDate)
            ? "OVERDUE"
            : openInvoice.status === "OVERDUE"
            ? "PENDING"
            : openInvoice.status,
          items: openInvoice.items.map((i) => ({
            id: i.id,
            description: i.description,
            amount: Number(i.amount),
          })),
        }
      : null,
    openInvoices: allOpenInvoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      billingMonth: inv.billingMonth || null,
      isStandalone: inv.isStandalone,
      dueDate: inv.dueDate.toISOString(),
      totalAmount: Number(inv.totalAmount),
      pixCopyPaste: inv.pixCopyPaste,
      pixQrCode: inv.pixQrCode,
      bankSlipUrl: inv.bankSlipUrl || null,
      boletoBarcode: inv.boletoBarcode || null,
      billingType: inv.billingType || null,
      status: isDateStrictlyOverdue(inv.dueDate)
        ? "OVERDUE"
        : inv.status === "OVERDUE"
        ? "PENDING"
        : inv.status,
      items: inv.items.map((i) => ({
        id: i.id,
        description: i.description,
        amount: Number(i.amount),
      })),
    })),
    nextCyclePreview: nextCyclePreview
      ? {
          billingMonth: nextCyclePreview.billingMonth,
          dueDate: nextCyclePreview.dueDate.toISOString(),
          billingDay: nextCyclePreview.billingDay,
          totalAmount: nextCyclePreview.totalAmount,
          items: nextCyclePreview.items,
        }
      : null,
    billingSummary: {
      isOverdue,
      totalOverdueAmount,
      allPaid,
      overdueInvoicesCount: overdueInvoices.length,
      overdueInstallmentsCount: overdueScheduledInstallments.length,
      hasOverdueInstallmentsWithoutInvoice: overdueScheduledInstallments.length > 0,
    },
    unbilledSustainability,
    upcomingInstallments: allInstallments
      .filter((inst) => inst.status === "SCHEDULED")
      .sort((a, b) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
      .map((inst) => ({
        id: inst.id,
        installmentNumber: inst.installmentNumber,
        amount: inst.amount,
        scheduledDate: inst.scheduledDate.toISOString(),
        billingMonth: inst.billingMonth,
        description: inst.description,
        projectName: inst.projectName,
        status: inst.status,
      })),
    invoicesHistory: client.invoices.map((inv) => {
      const isInvOverdue =
        (inv.status === "OVERDUE" || inv.status === "PENDING") &&
        isDateStrictlyOverdue(inv.dueDate);
      return {
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        dueDate: inv.dueDate.toISOString(),
        totalAmount: Number(inv.totalAmount),
        status: isInvOverdue ? "OVERDUE" : inv.status === "OVERDUE" ? "PENDING" : inv.status,
        paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
        receiptUrl: inv.receiptUrl || null,
        checkoutUrl: inv.checkoutUrl || inv.gatewayInvoiceUrl || null,
        gatewayInvoiceUrl: inv.checkoutUrl || inv.gatewayInvoiceUrl || null,
        bankSlipUrl: inv.bankSlipUrl || null,
      };
    }),
  };
}

export async function addTicketCommentAction(ticketId: string, comment: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  if (!comment || !comment.trim()) {
    return { success: false, error: "O comentário não pode ser vazio." };
  }

  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { id: true, status: true },
  });

  if (!ticket) {
    return { success: false, error: "Chamado não encontrado." };
  }

  const isAdmin = user.app_metadata?.role === "ADMIN" || user.email === "contato@mindsite.com.br";
  const authorName = isAdmin
    ? "Danilo (MindSite)"
    : user.user_metadata?.full_name || user.email?.split("@")[0] || "Cliente";

  await Promise.all([
    prisma.ticketComment.create({
      data: {
        ticketId,
        message: comment.trim(),
        authorName,
        isAdmin,
      },
    }),
    prisma.ticket.update({
      where: { id: ticketId },
      data: {
        updatedAt: new Date(),
        status: ticket.status === "WAITING_CLIENT" ? "OPEN" : ticket.status,
      },
    }),
  ]);

  revalidatePath("/portal/dashboard");
  revalidatePath("/admin/dashboard");
  return { success: true };
}

export async function createTicketAction(formData: {
  title: string;
  description: string;
  category: TicketCategory;
  projectId?: string;
  attachments?: Array<{ fileName: string; fileUrl: string; fileSize?: number; mimeType?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuário não autenticado." };
  }

  try {
    let projectId = formData.projectId;
    if (!projectId) {
      const activeProject = await prisma.project.findFirst({
        where: { userId: user.id, isActive: true },
      });
      if (!activeProject) {
        return { success: false, error: "Nenhum projeto ativo associado ao cliente." };
      }
      projectId = activeProject.id;
    }

    // SLAs: BASIC = 24h, INTERMEDIATE = 72h, ADVANCED = 168h (7 dias)
    let slaHours = 24;
    if (formData.category === "INTERMEDIATE") slaHours = 72;
    if (formData.category === "ADVANCED") slaHours = 168;

    const slaDueAt = new Date(Date.now() + slaHours * 60 * 60 * 1000);

    const ticket = await prisma.ticket.create({
      data: {
        title: formData.title,
        description: formData.description,
        category: formData.category,
        slaHours: slaHours,
        slaDueAt: slaDueAt,
        userId: user.id,
        projectId: projectId,
        attachments: {
          create:
            formData.attachments?.map((att) => ({
              fileName: att.fileName,
              fileUrl: att.fileUrl,
              fileSize: att.fileSize,
              mimeType: att.mimeType,
            })) || [],
        },
      },
    });

    revalidatePath("/portal/dashboard");
    revalidatePath("/admin/dashboard");
    return { success: true, ticketId: ticket.id };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro ao registrar chamado.";
    return { success: false, error: message };
  }
}

// 1. Geração de Signed URL segura com validade temporária (60 minutos)
export async function getAttachmentSignedUrlAction(attachmentIdOrUrl: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuário não autenticado." };
  }

  try {
    let normalizedLookup = attachmentIdOrUrl;
    if (normalizedLookup.includes("ticket-attachments/")) {
      normalizedLookup = normalizedLookup.split("ticket-attachments/")[1];
    } else if (normalizedLookup.startsWith("http://") || normalizedLookup.startsWith("https://")) {
      const urlObj = new URL(normalizedLookup);
      const segments = urlObj.pathname.split("/").filter(Boolean);
      const bucketIdx = segments.indexOf("ticket-attachments");
      if (bucketIdx !== -1 && bucketIdx < segments.length - 1) {
        normalizedLookup = segments.slice(bucketIdx + 1).join("/");
      } else {
        normalizedLookup = segments.slice(-2).join("/");
      }
    }
    if (normalizedLookup.includes("?")) {
      normalizedLookup = normalizedLookup.split("?")[0];
    }

    // Localiza obrigatoriamente o registro do anexo no banco
    const attachment = await prisma.ticketAttachment.findFirst({
      where: {
        OR: [
          { id: attachmentIdOrUrl },
          { fileUrl: attachmentIdOrUrl },
          { fileUrl: normalizedLookup },
        ],
      },
      select: {
        fileUrl: true,
        ticket: {
          select: {
            userId: true,
          },
        },
      },
    });

    if (!attachment) {
      return { success: false, error: "Anexo não localizado no banco de dados." };
    }

    const isAdmin =
      user.app_metadata?.role === "ADMIN" ||
      user.user_metadata?.role === "ADMIN" ||
      user.email === "contato@mindsite.com.br";

    if (!isAdmin && attachment.ticket.userId !== user.id) {
      return { success: false, error: "Acesso não autorizado a este anexo." };
    }

    let filePath = attachment.fileUrl;

    // Normaliza o caminho caso venha com URL pública estática antiga do Supabase
    if (filePath.includes("ticket-attachments/")) {
      filePath = filePath.split("ticket-attachments/")[1];
    } else if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
      const urlObj = new URL(filePath);
      const segments = urlObj.pathname.split("/").filter(Boolean);
      const bucketIdx = segments.indexOf("ticket-attachments");
      if (bucketIdx !== -1 && bucketIdx < segments.length - 1) {
        filePath = segments.slice(bucketIdx + 1).join("/");
      } else {
        filePath = segments.slice(-2).join("/");
      }
    }

    if (filePath.includes("?")) {
      filePath = filePath.split("?")[0];
    }

    // Garante a existência do bucket privado no Supabase
    try {
      await supabaseAdmin.storage.createBucket("ticket-attachments", { public: false });
    } catch {
      // Ignora caso bucket já exista
    }

    // Gera Signed URL com validade de 60 minutos (3600 segundos)
    const { data: signedData, error: signedError } = await supabaseAdmin.storage
      .from("ticket-attachments")
      .createSignedUrl(filePath, 3600);

    if (signedError || !signedData?.signedUrl) {
      console.error("Erro ao gerar Signed URL do anexo:", signedError);
      return {
        success: false,
        error: signedError?.message || "Arquivo não encontrado no armazenamento seguro.",
      };
    }

    return { success: true, signedUrl: signedData.signedUrl };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro interno ao processar anexo.";
    console.error("Exceção ao gerar Signed URL:", message);
    return { success: false, error: message };
  }
}

// 2. Upload de anexo sob demanda (apenas ao Salvar o chamado)
export async function uploadTicketAttachmentAction(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Usuário não autenticado." };
  }

  const file = formData.get("file") as File;
  if (!file) {
    return { success: false, error: "Nenhum arquivo enviado." };
  }

  try {
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const fileExt = file.name.split(".").pop() || "bin";
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${user.id}/${fileName}`;

    try {
      await supabaseAdmin.storage.createBucket("ticket-attachments", { public: false });
    } catch {
      // Ignora caso bucket já exista
    }

    const { error: uploadError } = await supabaseAdmin.storage
      .from("ticket-attachments")
      .upload(filePath, buffer, {
        contentType: file.type || "application/octet-stream",
        upsert: true,
      });

    if (uploadError) {
      console.error("Erro no upload do anexo:", uploadError);
      return { success: false, error: uploadError.message };
    }

    return {
      success: true,
      fileName: file.name,
      fileUrl: filePath,
      fileSize: file.size,
      mimeType: file.type,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro desconhecido no upload do anexo.";
    return { success: false, error: message };
  }
}

export async function clientSelfIssueInvoiceAction(payload: {
  selectedInstallmentIds: string[];
  includeSustainability?: boolean;
  includeCurrentInvoice?: boolean;
  paymentMethod?: "PIX" | "BOLETO" | "CREDIT_CARD";
}): Promise<
  | ({ success: true } & TransparentCheckoutData)
  | { success: false; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  const [client, sustContract] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        fullName: true,
        companyName: true,
        email: true,
        phone: true,
        document: true,
        postalCode: true,
        addressNumber: true,
        asaasCustomerId: true,
        invoices: {
          where: { status: "PENDING" },
          take: 10,
          select: {
            id: true,
            invoiceNumber: true,
            totalAmount: true,
            dueDate: true,
          },
        },
        projects: {
          select: {
            name: true,
            contracts: {
              select: {
                installments: {
                  where: { id: { in: payload.selectedInstallmentIds }, status: "SCHEDULED" },
                  select: {
                    id: true,
                    installmentNumber: true,
                    amount: true,
                    scheduledDate: true,
                    description: true,
                  },
                },
              },
            },
          },
        },
      },
    }),
    prisma.contract.findFirst({
      where: {
        userId: user.id,
        contractType: "SUSTAINABILITY",
        status: "ACTIVE",
      },
      select: {
        id: true,
        title: true,
        totalAmount: true,
      },
    }),
  ]);

  if (!client) {
    return { success: false, error: "Cliente não encontrado." };
  }

  let totalAmount = 0;
  const itemsToBill: Array<{ description: string; amount: number; installmentId?: string }> = [];
  const selectedInstallmentsList: Array<{ id: string; amount: number; scheduledDate: Date }> = [];

  // 1. Inclui fatura corrente se solicitado
  if (payload.includeCurrentInvoice && client.invoices[0]) {
    totalAmount += Number(client.invoices[0].totalAmount);
    itemsToBill.push({
      description: `Fatura Vigente (${client.invoices[0].invoiceNumber})`,
      amount: Number(client.invoices[0].totalAmount),
    });
  }

  // 2. Inclui mensalidade de sustentação do mês vigente se selecionado
  if (payload.includeSustainability && sustContract && Number(sustContract.totalAmount) > 0) {
    const sustAmount = Number(sustContract.totalAmount);
    totalAmount += sustAmount;
    const now = new Date();
    itemsToBill.push({
      description: `${sustContract.title || "Sustentação Mensal"} (${now.toLocaleDateString("pt-BR", { month: "2-digit", year: "numeric" })})`,
      amount: sustAmount,
    });
  }

  // 3. Soma as parcelas SCHEDULED selecionadas pelo cliente
  client.projects.forEach((proj) => {
    proj.contracts.forEach((cont) => {
      cont.installments.forEach((inst) => {
        const val = Number(inst.amount);
        totalAmount += val;
        itemsToBill.push({
          description: `${inst.description || `Parcela ${inst.installmentNumber}`} (${proj.name})`,
          amount: val,
          installmentId: inst.id,
        });
        selectedInstallmentsList.push({
          id: inst.id,
          amount: val,
          scheduledDate: inst.scheduledDate,
        });
      });
    });
  });

  if (totalAmount <= 0) {
    return { success: false, error: "Nenhum item selecionado para emissão da fatura." };
  }

  const invoiceNumber = `INV-${Date.now().toString().slice(-6)}`;

  let dueDate = new Date();
  if (selectedInstallmentsList.length > 0) {
    selectedInstallmentsList.sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime());
    dueDate = selectedInstallmentsList[0].scheduledDate;
  } else if (payload.includeCurrentInvoice && client.invoices[0]) {
    dueDate = client.invoices[0].dueDate;
  }

  const isOverdue = isDateStrictlyOverdue(dueDate);
  const initialStatus: InvoiceStatus = isOverdue ? "OVERDUE" : "PENDING";

  // Regra única Asaas: sempre BOLETO (ativa DDA + PDF + QR Code Pix + aceita payWithCreditCard)
  let asaasCustomerId: string;
  let asaasPayment;
  try {
    asaasCustomerId = await ensureAsaasCustomer(client);
    asaasPayment = await createAsaasPayment({
      customer: asaasCustomerId,
      billingType: "BOLETO",
      value: totalAmount,
      dueDate,
      description: itemsToBill.map((item) => item.description).join(" | "),
      externalReference: invoiceNumber,
    });
  } catch (asaasErr: unknown) {
    const message =
      asaasErr instanceof Error
        ? asaasErr.message
        : "Não foi possível gerar a cobrança no gateway de pagamento.";
    return { success: false, error: message };
  }

  const portalBillingUrl = `${getAppBaseUrl()}/portal/dashboard?aba=faturas`;

  // 5. Salva a fatura no Prisma e vincula as parcelas dentro de uma transação resiliente
  const invoice = await prisma.$transaction(
    async (tx) => {
      const createdInvoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          billingMonth: null,
          isStandalone: true,
          dueDate,
          totalAmount: Number(totalAmount),
          status: initialStatus,
          paymentMethod: "BOLETO",
          asaasPaymentId: asaasPayment.asaasPaymentId,
          billingType: "BOLETO",
          checkoutUrl: portalBillingUrl,
          gatewayInvoiceUrl: portalBillingUrl,
          bankSlipUrl: asaasPayment.bankSlipUrl,
          boletoBarcode: asaasPayment.boletoBarcode,
          pixQrCode: asaasPayment.pixQrCode,
          pixCopyPaste: asaasPayment.pixCopyPaste,
          userId: client.id,
          items: {
            create: itemsToBill.map((item) => ({
              description: item.description,
              amount: Number(item.amount),
            })),
          },
        },
        select: {
          id: true,
          invoiceNumber: true,
          dueDate: true,
          totalAmount: true,
          status: true,
          bankSlipUrl: true,
          boletoBarcode: true,
          pixQrCode: true,
          pixCopyPaste: true,
          items: {
            select: {
              id: true,
              description: true,
              amount: true,
            },
          },
        },
      });

      for (let i = 0; i < itemsToBill.length; i++) {
        const item = itemsToBill[i];
        if (item.installmentId && createdInvoice.items[i]) {
          await tx.contractInstallment.update({
            where: { id: item.installmentId },
            data: {
              status: "BILLED",
              invoiceItemId: createdInvoice.items[i].id,
            },
          });
        }
      }

      return createdInvoice;
    },
    { maxWait: 10000, timeout: 20000 }
  );

  revalidatePath("/portal/dashboard");
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/clients");

  return {
    success: true,
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    totalAmount: Number(invoice.totalAmount),
    dueDate: invoice.dueDate.toISOString(),
    status: invoice.status,
    items: invoice.items.map((it) => ({
      id: it.id,
      description: it.description,
      amount: Number(it.amount),
    })),
    pixQrCode: invoice.pixQrCode,
    pixCopyPaste: invoice.pixCopyPaste,
    boletoBarcode: invoice.boletoBarcode,
    bankSlipUrl: invoice.bankSlipUrl,
    clientBillingInfo: {
      postalCode: client.postalCode || null,
      addressNumber: client.addressNumber || null,
    },
  };
}

export async function getInvoiceCheckoutDataAction(
  invoiceId: string
): Promise<
  | { success: true; data: TransparentCheckoutData }
  | { success: false; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  if (!invoiceId) {
    return { success: false, error: "Fatura inválida." };
  }

  const invoice = await prisma.invoice.findFirst({
    where: {
      id: invoiceId,
      userId: user.id,
    },
    include: {
      items: {
        select: {
          id: true,
          description: true,
          amount: true,
        },
      },
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          companyName: true,
          document: true,
          phone: true,
          postalCode: true,
          addressNumber: true,
          asaasCustomerId: true,
        },
      },
    },
  });

  if (!invoice) {
    return { success: false, error: "Fatura não encontrada." };
  }

  if (invoice.status === "PAID") {
    return { success: false, error: "Esta fatura já foi liquidada." };
  }

  if (invoice.status === "CANCELLED" || invoice.status === "REFUNDED") {
    return { success: false, error: "Esta fatura não está disponível para pagamento." };
  }

  let pixQrCode = invoice.pixQrCode;
  let pixCopyPaste = invoice.pixCopyPaste;
  let boletoBarcode = invoice.boletoBarcode;
  let bankSlipUrl = invoice.bankSlipUrl;

  try {
    if (!invoice.asaasPaymentId) {
      const asaasCustomerId = await ensureAsaasCustomer(invoice.user);
      const description =
        invoice.items.map((it) => it.description).join(" | ") ||
        `Fatura ${invoice.invoiceNumber}`;
      const created = await createAsaasPayment({
        customer: asaasCustomerId,
        billingType: "BOLETO",
        value: Number(invoice.totalAmount),
        dueDate: invoice.dueDate,
        description,
        externalReference: invoice.invoiceNumber,
      });

      pixQrCode = created.pixQrCode;
      pixCopyPaste = created.pixCopyPaste;
      boletoBarcode = created.boletoBarcode;
      bankSlipUrl = created.bankSlipUrl;

      await prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          asaasPaymentId: created.asaasPaymentId,
          billingType: "BOLETO",
          checkoutUrl: `${getAppBaseUrl()}/portal/dashboard?aba=faturas`,
          gatewayInvoiceUrl: `${getAppBaseUrl()}/portal/dashboard?aba=faturas`,
          bankSlipUrl,
          boletoBarcode,
          pixQrCode,
          pixCopyPaste,
        },
      });
    } else if (!pixQrCode || !pixCopyPaste || !boletoBarcode || !bankSlipUrl) {
      const details = await fetchAsaasPaymentBillingDetails(
        invoice.asaasPaymentId,
        { includePaymentLookup: !bankSlipUrl }
      );

      const nextPixQr = pixQrCode || details.pixQrCode;
      const nextPixCopy = pixCopyPaste || details.pixCopyPaste;
      const nextBarcode = boletoBarcode || details.boletoBarcode;
      const nextSlip = bankSlipUrl || details.bankSlipUrl;

      if (
        nextPixQr !== pixQrCode ||
        nextPixCopy !== pixCopyPaste ||
        nextBarcode !== boletoBarcode ||
        nextSlip !== bankSlipUrl
      ) {
        pixQrCode = nextPixQr;
        pixCopyPaste = nextPixCopy;
        boletoBarcode = nextBarcode;
        bankSlipUrl = nextSlip;

        await prisma.invoice.update({
          where: { id: invoice.id },
          data: {
            pixQrCode,
            pixCopyPaste,
            boletoBarcode,
            bankSlipUrl,
          },
        });
      }
    }
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Não foi possível carregar os dados de pagamento.";
    return { success: false, error: message };
  }

  return {
    success: true,
    data: {
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      totalAmount: Number(invoice.totalAmount),
      dueDate: invoice.dueDate.toISOString(),
      status: isDateStrictlyOverdue(invoice.dueDate)
        ? "OVERDUE"
        : invoice.status,
      items: invoice.items.map((it) => ({
        id: it.id,
        description: it.description,
        amount: Number(it.amount),
      })),
      pixQrCode,
      pixCopyPaste,
      boletoBarcode,
      bankSlipUrl,
      clientBillingInfo: {
        postalCode: invoice.user.postalCode || null,
        addressNumber: invoice.user.addressNumber || null,
      },
    },
  };
}

export async function payInvoiceWithCardAction(payload: {
  invoiceId: string;
  holderName: string;
  cardNumber: string;
  expiryMonth: string;
  expiryYear: string;
  ccv: string;
  postalCode?: string;
  addressNumber?: string;
}): Promise<
  | { success: true; status: string }
  | { success: false; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  const invoice = await prisma.invoice.findFirst({
    where: {
      id: payload.invoiceId,
      userId: user.id,
    },
    include: {
      items: {
        select: {
          description: true,
        },
      },
      user: {
        select: {
          id: true,
          email: true,
          fullName: true,
          companyName: true,
          document: true,
          phone: true,
          postalCode: true,
          addressNumber: true,
          asaasCustomerId: true,
        },
      },
    },
  });

  if (!invoice) {
    return { success: false, error: "Fatura não encontrada." };
  }

  if (invoice.status === "PAID") {
    return { success: true, status: "PAID" };
  }

  if (invoice.status === "CANCELLED" || invoice.status === "REFUNDED") {
    return { success: false, error: "Esta fatura não está disponível para pagamento." };
  }

  const cleanPostalCode = (
    payload.postalCode ||
    invoice.user.postalCode ||
    ""
  ).replace(/\D/g, "");
  const cleanAddressNumber = (
    payload.addressNumber ||
    invoice.user.addressNumber ||
    ""
  ).trim();

  if (cleanPostalCode.length !== 8) {
    return {
      success: false,
      error: "Informe um CEP válido com 8 dígitos para confirmar o pagamento com cartão.",
    };
  }

  if (!cleanAddressNumber) {
    return {
      success: false,
      error: "Informe o número do endereço de cobrança para confirmar o pagamento com cartão.",
    };
  }

  const cleanDocument = (invoice.user.document || "").replace(/\D/g, "");
  if (cleanDocument.length !== 11 && cleanDocument.length !== 14) {
    return {
      success: false,
      error: "CPF ou CNPJ não cadastrado no seu perfil. Atualize seu cadastro ou pague via Pix.",
    };
  }

  // Persiste CEP e número no cadastro do usuário para não solicitar novamente
  if (payload.postalCode || payload.addressNumber) {
    await prisma.user
      .update({
        where: { id: invoice.user.id },
        data: {
          ...(payload.postalCode ? { postalCode: cleanPostalCode } : {}),
          ...(payload.addressNumber ? { addressNumber: cleanAddressNumber } : {}),
        },
      })
      .catch(() => {
        // não bloqueia o pagamento caso a atualização auxiliar falhe
      });
  }

  let asaasPaymentId = invoice.asaasPaymentId;
  if (!asaasPaymentId) {
    try {
      const asaasCustomerId = await ensureAsaasCustomer({
        ...invoice.user,
        postalCode: cleanPostalCode,
        addressNumber: cleanAddressNumber,
      });
      const created = await createAsaasPayment({
        customer: asaasCustomerId,
        billingType: "BOLETO",
        value: Number(invoice.totalAmount),
        dueDate: invoice.dueDate,
        description:
          invoice.items.map((it) => it.description).join(" | ") ||
          `Fatura ${invoice.invoiceNumber}`,
        externalReference: invoice.invoiceNumber,
      });

      asaasPaymentId = created.asaasPaymentId;
      await prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          asaasPaymentId,
          billingType: "BOLETO",
          bankSlipUrl: created.bankSlipUrl,
          boletoBarcode: created.boletoBarcode,
          pixQrCode: created.pixQrCode,
          pixCopyPaste: created.pixCopyPaste,
        },
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível preparar a cobrança para pagamento com cartão.";
      return { success: false, error: message };
    }
  }

  let remoteIp: string | null = null;
  try {
    const reqHeaders = await headers();
    const forwarded = reqHeaders.get("x-forwarded-for");
    remoteIp =
      (forwarded ? forwarded.split(",")[0]?.trim() : null) ||
      reqHeaders.get("x-real-ip") ||
      null;
  } catch {
    remoteIp = null;
  }

  try {
    const cardResult = await payAsaasPaymentWithCreditCard({
      asaasPaymentId,
      creditCard: {
        holderName: payload.holderName,
        number: payload.cardNumber,
        expiryMonth: payload.expiryMonth,
        expiryYear: payload.expiryYear,
        ccv: payload.ccv,
      },
      creditCardHolderInfo: {
        name: invoice.user.fullName || invoice.user.companyName || payload.holderName,
        email: invoice.user.email,
        cpfCnpj: cleanDocument,
        postalCode: cleanPostalCode,
        addressNumber: cleanAddressNumber,
        phone: invoice.user.phone,
      },
      remoteIp,
    });

    const normalizedStatus = (cardResult.status || "").toUpperCase();
    if (
      normalizedStatus === "CONFIRMED" ||
      normalizedStatus === "RECEIVED" ||
      normalizedStatus === "RECEIVED_IN_CASH"
    ) {
      await settleInvoiceAtomically({
        invoiceId: invoice.id,
        paymentMethod: PaymentMethod.CREDIT_CARD,
        billingType: "CREDIT_CARD",
        receiptUrl: cardResult.transactionReceiptUrl,
        paidAt: new Date(),
        source: "TRANSPARENT_CREDIT_CARD",
        extraDetails: {
          creditCardBrand: cardResult.creditCardBrand,
          creditCardLast4: cardResult.creditCardNumber,
        },
      });

      return { success: true, status: "PAID" };
    }

    return { success: true, status: normalizedStatus || "PENDING" };
  } catch (err: unknown) {
    const message =
      err instanceof Error
        ? err.message
        : "Pagamento recusado pela operadora do cartão. Verifique os dados ou tente via Pix.";
    return { success: false, error: message };
  }
}

export async function checkInvoicePaymentStatusAction(
  invoiceId: string
): Promise<
  | { success: true; status: string }
  | { success: false; error: string }
> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  const invoice = await prisma.invoice.findFirst({
    where: {
      id: invoiceId,
      userId: user.id,
    },
    select: {
      id: true,
      status: true,
      asaasPaymentId: true,
      billingType: true,
    },
  });

  if (!invoice) {
    return { success: false, error: "Fatura não encontrada." };
  }

  if (invoice.status === "PAID") {
    return { success: true, status: "PAID" };
  }

  if (invoice.asaasPaymentId) {
    const asaasStatus = await getAsaasPaymentStatus(invoice.asaasPaymentId);
    const normalized = (asaasStatus?.status || "").toUpperCase();

    if (
      normalized === "RECEIVED" ||
      normalized === "CONFIRMED" ||
      normalized === "RECEIVED_IN_CASH"
    ) {
      const paidAtRaw = asaasStatus?.paymentDate || asaasStatus?.confirmedDate;
      const paidAtDate = paidAtRaw
        ? new Date(
            paidAtRaw.includes("T") ? paidAtRaw : `${paidAtRaw}T12:00:00.000Z`
          )
        : new Date();

      await settleInvoiceAtomically({
        invoiceId: invoice.id,
        paymentMethod: mapAsaasBillingToMethod(
          asaasStatus?.billingType || invoice.billingType
        ),
        billingType: asaasStatus?.billingType || invoice.billingType,
        receiptUrl: asaasStatus?.transactionReceiptUrl || null,
        paidAt: paidAtDate,
        source: "TRANSPARENT_PIX_POLLING",
        extraDetails: {
          asaasStatus: normalized,
        },
      });

      return { success: true, status: "PAID" };
    }
  }

  return { success: true, status: invoice.status };
}

export async function generateConsolidatedPaymentAction(payload: {
  includeCurrentInvoice: boolean;
  selectedInstallmentIds: string[];
  includeSustainability?: boolean;
  paymentMethod: "PIX" | "BOLETO";
}) {
  return clientSelfIssueInvoiceAction(payload);
}

export async function updateClientProfileAction(data: {
  fullName?: string;
  phone?: string;
  address?: string;
  secondaryEmail?: string;
  avatarUrl?: string;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(data.fullName !== undefined ? { fullName: data.fullName } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.address !== undefined ? { address: data.address } : {}),
        ...(data.secondaryEmail !== undefined ? { secondaryEmail: data.secondaryEmail } : {}),
        ...(data.avatarUrl !== undefined ? { avatarUrl: data.avatarUrl } : {}),
      },
    });

    // Auditoria LGPD
    await logAudit(user.id, "PROFILE_EDIT", {
      fields: Object.keys(data),
      timestamp: new Date().toISOString(),
    });

    revalidatePath("/portal/dashboard");
    revalidatePath("/portal/perfil");
    return { success: true, user: updated };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao salvar perfil.";
    console.error("Erro ao atualizar perfil:", message);
    return { success: false, error: message };
  }
}

export async function completeFirstLoginAction(options?: { passwordChanged?: boolean }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { success: false, error: "Não autenticado." };
  }

  try {
    const adminClient = createAdminClient();
    await adminClient.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...user.user_metadata,
        first_login: false,
      },
    });

    if (options?.passwordChanged) {
      await logAudit(user.id, "PASSWORD_CHANGE", {
        reason: "FIRST_LOGIN",
        timestamp: new Date().toISOString(),
      });
    }

    revalidatePath("/portal/dashboard");
    return { success: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Erro ao concluir primeiro login.";
    console.error("Erro ao atualizar first_login:", message);
    return { success: false, error: message };
  }
}

export async function logPasswordChangeAuditAction() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { success: false };

  await logAudit(user.id, "PASSWORD_CHANGE", {
    reason: "PROFILE_CHANGE",
    timestamp: new Date().toISOString(),
  });

  return { success: true };
}

export async function getClientProfileData() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Não autenticado.");
  }

  const client = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      fullName: true,
      email: true,
      secondaryEmail: true,
      phone: true,
      address: true,
      document: true,
      avatarUrl: true,
      companyName: true,
    },
  });

  if (!client) {
    throw new Error("Cliente não encontrado.");
  }

  return {
    id: client.id,
    fullName: client.fullName || "",
    email: client.email,
    secondaryEmail: client.secondaryEmail || "",
    phone: client.phone || "",
    address: client.address || "",
    document: client.document || "",
    avatarUrl: client.avatarUrl || "",
    companyName: client.companyName || "",
  };
}
