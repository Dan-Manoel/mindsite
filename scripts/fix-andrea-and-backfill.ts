import { prisma } from "@/lib/prisma";
import { deleteAsaasPayment } from "@/lib/payment/asaas";
import {
  closeMonthlyInvoiceForClient,
  getBillingDateForMonth,
  getBillingMonthFromDate,
} from "@/lib/billing/consolidateInvoice";

// Normaliza ASAAS_API_KEY quando carregada via node --env-file a partir de .env.local com escape Next.js (\$...)
if (process.env.ASAAS_API_KEY && process.env.ASAAS_API_KEY.includes("\\$")) {
  process.env.ASAAS_API_KEY = process.env.ASAAS_API_KEY.replace(/\\\$/g, "$");
}

const TARGET_CANCEL_INVOICE_NUMBERS = [
  "INV-223372-103",
  "INV-202612-2987",
  "INV-017461-832",
];

function formatBrDate(d: Date): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

async function main() {
  console.log("=== INICIANDO BACKFILL GERAL E SANEAMENTO DA ANDREA (INSTITUTO KOKOPELLI) ===");

  // 1. Backfill geral: preenche billingMonth em todas as ContractInstallment sem billingMonth
  const installmentsWithoutMonth = await prisma.contractInstallment.findMany({
    where: { billingMonth: null },
    select: { id: true, scheduledDate: true },
  });

  let backfilledCount = 0;
  for (const inst of installmentsWithoutMonth) {
    const computedMonth = getBillingMonthFromDate(inst.scheduledDate);
    await prisma.contractInstallment.update({
      where: { id: inst.id },
      data: { billingMonth: computedMonth },
    });
    backfilledCount++;
  }
  console.log(`[1/5] Backfill geral concluido: ${backfilledCount} parcela(s) atualizada(s) com billingMonth.`);

  // 2. Localiza a cliente Andrea (Instituto Kokopelli / Portal Institucional / Wellness Pass)
  const andrea = await prisma.user.findFirst({
    where: {
      OR: [
        { companyName: { contains: "Kokopelli", mode: "insensitive" } },
        { projects: { some: { name: { contains: "Wellness Pass", mode: "insensitive" } } } },
        { projects: { some: { name: { contains: "Portal Institucional", mode: "insensitive" } } } },
      ],
    },
    include: {
      projects: {
        include: {
          contracts: {
            include: {
              installments: {
                orderBy: { scheduledDate: "asc" },
              },
            },
          },
        },
      },
      invoices: {
        where: {
          invoiceNumber: { in: TARGET_CANCEL_INVOICE_NUMBERS },
        },
        include: {
          items: { select: { id: true, description: true, amount: true } },
        },
      },
    },
  });

  if (!andrea) {
    throw new Error("Usuaria Andrea (Instituto Kokopelli) nao localizada no banco de dados.");
  }

  console.log(
    `[2/5] Cliente localizada: ${andrea.fullName || andrea.companyName} (${andrea.email}) | ID: ${andrea.id}`
  );

  // Define billingDay = 5
  await prisma.user.update({
    where: { id: andrea.id },
    data: { billingDay: 5 },
  });

  // 3. Normaliza scheduledDate e billingMonth de todas as parcelas nao pagas (SCHEDULED e BILLED) para o dia 5
  const normalizedInstallments: Array<{
    id: string;
    description: string;
    beforeDate: string;
    afterDate: string;
    billingMonth: string;
  }> = [];

  for (const project of andrea.projects) {
    for (const contract of project.contracts) {
      for (const inst of contract.installments) {
        if (inst.status !== "SCHEDULED" && inst.status !== "BILLED") continue;

        const month = inst.billingMonth || getBillingMonthFromDate(inst.scheduledDate);
        const normalizedDate = getBillingDateForMonth(month, 5);
        const beforeStr = formatBrDate(inst.scheduledDate);
        const afterStr = formatBrDate(normalizedDate);

        await prisma.contractInstallment.update({
          where: { id: inst.id },
          data: {
            billingMonth: month,
            scheduledDate: normalizedDate,
          },
        });

        normalizedInstallments.push({
          id: inst.id,
          description: `${project.name} / ${inst.description || `Parcela ${inst.installmentNumber}`}`,
          beforeDate: beforeStr,
          afterDate: afterStr,
          billingMonth: month,
        });
      }
    }
  }

  console.log(
    `[3/5] Normalizacao de datas concluida: ${normalizedInstallments.length} parcela(s) alinhada(s) ao dia 5.`
  );
  for (const row of normalizedInstallments) {
    if (row.beforeDate !== row.afterDate) {
      console.log(`   - ${row.description}: ${row.beforeDate} -> ${row.afterDate} (${row.billingMonth})`);
    }
  }

  // 4. Cancela as 3 faturas abertas de dezembro/2026 no Asaas e no Prisma, revertendo parcelas para SCHEDULED
  const cancelledSummary: Array<{
    invoiceId: string;
    invoiceNumber: string;
    previousStatus: string;
    asaasPaymentId: string | null;
    asaasDeleted: boolean;
  }> = [];

  for (const inv of andrea.invoices) {
    if (inv.status === "PAID") {
      console.warn(`   ! Ignorando fatura #${inv.invoiceNumber} pois ja esta PAID.`);
      continue;
    }

    let asaasDeleted = false;
    if (inv.asaasPaymentId) {
      const delRes = await deleteAsaasPayment(inv.asaasPaymentId);
      asaasDeleted = delRes.deleted;
      if (!delRes.deleted) {
        console.warn(
          `   ! Aviso ao deletar cobrança Asaas ${inv.asaasPaymentId} (#${inv.invoiceNumber}): ${delRes.error || "desconhecido"}`
        );
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.invoice.update({
        where: { id: inv.id },
        data: { status: "CANCELLED" },
      });

      const itemIds = inv.items.map((it) => it.id);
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
    });

    cancelledSummary.push({
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      previousStatus: inv.status,
      asaasPaymentId: inv.asaasPaymentId,
      asaasDeleted,
    });
  }

  console.log(`[4/5] Faturas canceladas (${cancelledSummary.length}):`);
  for (const c of cancelledSummary) {
    console.log(
      `   - #${c.invoiceNumber} (id=${c.invoiceId}, asaas=${c.asaasPaymentId || "N/A"}, asaasDeleted=${c.asaasDeleted})`
    );
  }

  // 5. Gera 1 unica fatura consolidada de 2026-12 (vencimento 05/12/2026) SEM disparar e-mail
  const consolidated = await closeMonthlyInvoiceForClient({
    userId: andrea.id,
    billingMonth: "2026-12",
    sendEmail: false,
  });

  if (consolidated.skipped) {
    console.error("[5/5] Consolidacao ignorada:", consolidated);
    process.exitCode = 1;
    return;
  }

  console.log("\n=== RESUMO DA NOVA FATURA CONSOLIDADA ===");
  console.log(`Invoice ID:      ${consolidated.invoiceId}`);
  console.log(`Invoice Number:  #${consolidated.invoiceNumber}`);
  console.log(`Competencia:     ${consolidated.billingMonth}`);
  console.log(`Vencimento:      ${formatBrDate(consolidated.dueDate)}`);
  console.log(`Valor Total:     R$ ${consolidated.totalAmount.toFixed(2).replace(".", ",")}`);
  console.log(`E-mail Enviado:  ${consolidated.emailSent}`);
  console.log(`Itens Vinculados (${consolidated.itemsCount}):`);
  for (const item of consolidated.items) {
    console.log(
      `   - [${item.type}] ${item.description}: R$ ${item.amount.toFixed(2).replace(".", ",")}`
    );
  }
  console.log("=========================================\n");
}

main()
  .catch((err) => {
    console.error("Erro fatal no script de saneamento:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
