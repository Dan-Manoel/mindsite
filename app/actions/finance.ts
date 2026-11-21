"use server";

import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { MonthlyRealizedRevenue, RevenueAnalyticsResult } from "./finance.types";

/**
 * Validação de acesso restrito a administradores.
 */
async function assertAdminUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Não autenticado.");
  }

  const role = user.app_metadata?.role || user.user_metadata?.role;
  const isDanilo = user.email === "contato@mindsite.com.br";

  if (!isDanilo && role !== "ADMIN") {
    const dbUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { role: true },
    });
    if (!dbUser || dbUser.role !== "ADMIN") {
      throw new Error("Acesso não autorizado.");
    }
  }

  return user;
}

/**
 * Utilitário para extrair ano, mês (0..11) e dia segundo o fuso America/Sao_Paulo
 */
function getSaoPauloDate(d: Date): { year: number; month: number; day: number } {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const parts = formatter.formatToParts(d);
  const partMap: Record<string, string> = {};
  for (const p of parts) {
    partMap[p.type] = p.value;
  }
  return {
    year: parseInt(partMap.year, 10),
    month: parseInt(partMap.month, 10) - 1,
    day: parseInt(partMap.day, 10),
  };
}

/**
 * Função interna de agregação da receita projetada e realizada em uma janela unificada de 12 meses:
 * -6 meses anteriores + mês atual (0) + 5 meses futuros (+1..+5).
 *
 * Para cada mês da janela:
 * - Barra 1 (Projetado / Meta): Soma de Invoice não canceladas (dueDate no mês) +
 *   ContractInstallment sem fatura (scheduledDate no mês) +
 *   projeção de contratos SUSTAINABILITY ativos para meses presentes/futuros (offset >= 0).
 * - Barra 2 (Realizado Líquido): Soma de Invoice com status === "PAID" agrupadas estritamente
 *   pelo mês de paidAt (fuso America/Sao_Paulo). Para meses futuros (offset > 0), o valor realizado é 0.
 */
export async function calculateRevenueAnalytics(prefetched?: {
  invoices: Array<{
    id: string;
    totalAmount: number | { toNumber?: () => number } | string;
    status: string;
    paidAt: Date | null;
    dueDate: Date;
  }>;
  unbilledInstallments: Array<{
    id: string;
    amount: number | { toNumber?: () => number } | string;
    status: string;
    scheduledDate: Date;
    updatedAt?: Date;
  }>;
  activeSustainabilityMrr?: number;
}): Promise<{
  monthlyStats: MonthlyRealizedRevenue[];
  totalRealized: number;
  totalProjected: number;
  averageMonthlyRealized: number;
  totalCount: number;
}> {
  const shortMonths = [
    "JAN", "FEV", "MAR", "ABR", "MAI", "JUN",
    "JUL", "AGO", "SET", "OUT", "NOV", "DEZ",
  ];
  const nowSP = getSaoPauloDate(new Date());

  // Constrói os 12 meses (-6 meses passados + mês atual 0 + 5 meses futuros)
  const monthsList: Array<{
    offset: number;
    year: number;
    month: number;
    key: string;
    monthLabel: string;
  }> = [];

  for (let offset = -6; offset <= 5; offset++) {
    let targetYear = nowSP.year;
    let targetMonth = nowSP.month + offset;
    while (targetMonth < 0) {
      targetMonth += 12;
      targetYear -= 1;
    }
    while (targetMonth > 11) {
      targetMonth -= 12;
      targetYear += 1;
    }
    const key = `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}`;
    const monthLabel = `${shortMonths[targetMonth]}/${targetYear.toString().slice(-2)}`;
    monthsList.push({ offset, year: targetYear, month: targetMonth, key, monthLabel });
  }

  // Datas de corte para a consulta no banco
  const startWindowDate = new Date(Date.UTC(monthsList[0].year, monthsList[0].month - 1, 1));
  const lastSlot = monthsList[monthsList.length - 1];
  const endWindowDate = new Date(Date.UTC(lastSlot.year, lastSlot.month + 2, 0, 23, 59, 59));

  const [windowInvoices, windowInstallments, activeSustContracts] = prefetched
    ? [
        prefetched.invoices,
        prefetched.unbilledInstallments,
        prefetched.activeSustainabilityMrr !== undefined
          ? [{ totalAmount: prefetched.activeSustainabilityMrr }]
          : await prisma.contract
              .findMany({
                where: {
                  contractType: "SUSTAINABILITY",
                  status: "ACTIVE",
                },
                select: { totalAmount: true },
              })
              .catch(() => []),
      ]
    : await Promise.all([
        prisma.invoice
          .findMany({
            where: {
              OR: [
                {
                  status: "PAID",
                  paidAt: { not: null, gte: startWindowDate, lte: endWindowDate },
                },
                {
                  status: { notIn: ["CANCELLED", "DRAFT"] },
                  dueDate: { gte: startWindowDate, lte: endWindowDate },
                },
              ],
            },
            select: {
              id: true,
              totalAmount: true,
              status: true,
              paidAt: true,
              dueDate: true,
            },
          })
          .catch((err) => {
            console.error("Erro ao consultar faturas em calculateRevenueAnalytics:", err);
            return [];
          }),
        prisma.contractInstallment
          .findMany({
            where: {
              status: { not: "CANCELLED" },
              invoiceItemId: null,
              scheduledDate: { gte: startWindowDate, lte: endWindowDate },
            },
            select: {
              id: true,
              amount: true,
              status: true,
              scheduledDate: true,
              updatedAt: true,
            },
          })
          .catch((err) => {
            console.error("Erro ao consultar parcelas em calculateRevenueAnalytics:", err);
            return [];
          }),
        prisma.contract
          .findMany({
            where: {
              contractType: "SUSTAINABILITY",
              status: "ACTIVE",
            },
            select: { totalAmount: true },
          })
          .catch(() => []),
      ]);

  const activeSustainabilityMrr = activeSustContracts.reduce(
    (sum, c) => sum + Number(c.totalAmount || 0),
    0
  );

  const paidInvoices = windowInvoices.filter(
    (inv) => inv.status === "PAID" && inv.paidAt !== null
  );
  const nonCancelledInvoices = windowInvoices.filter(
    (inv) => inv.status !== "CANCELLED" && inv.status !== "DRAFT"
  );
  const unbilledInstallments = windowInstallments.filter(
    (inst) => inst.status !== "CANCELLED"
  );

  // Agrupamento temporal pelos 12 meses (-6 a +5)
  const monthlyStats: MonthlyRealizedRevenue[] = monthsList.map((slot) => {
    let realizedAmount = 0;
    let count = 0;
    let projectedAmount = 0;

    // 1. Barra Projetado / Meta:
    // A) Soma de Invoice não canceladas com dueDate no mês
    for (const inv of nonCancelledInvoices) {
      const sp = getSaoPauloDate(inv.dueDate);
      if (sp.year === slot.year && sp.month === slot.month) {
        projectedAmount += Number(inv.totalAmount);
      }
    }

    // B) Soma de ContractInstallment sem fatura (invoiceItemId == null) com scheduledDate no mês
    for (const inst of unbilledInstallments) {
      const sp = getSaoPauloDate(inst.scheduledDate);
      if (sp.year === slot.year && sp.month === slot.month) {
        projectedAmount += Number(inst.amount);
      }
    }

    // C) Projeção de contratos SUSTAINABILITY ativos para meses presentes/futuros (offset >= 0)
    if (slot.offset >= 0) {
      projectedAmount += activeSustainabilityMrr;
    }

    // 2. Barra Realizado Líquido:
    // Estritamente soma de Invoice com status === "PAID" agrupadas pelo mês de paidAt (fuso America/Sao_Paulo).
    // Para meses futuros subsequentes ao mês atual (offset > 0), o valor realizado é estritamente 0.
    if (slot.offset <= 0) {
      for (const inv of paidInvoices) {
        if (inv.paidAt) {
          const sp = getSaoPauloDate(inv.paidAt);
          if (sp.year === slot.year && sp.month === slot.month) {
            realizedAmount += Number(inv.totalAmount);
            count += 1;
          }
        }
      }
    }

    return {
      monthLabel: slot.monthLabel,
      realizedAmount: Number(realizedAmount.toFixed(2)),
      projectedAmount: Number(projectedAmount.toFixed(2)),
      count,
    };
  });

  const totalRealized = Number(
    monthlyStats.reduce((acc, m) => acc + m.realizedAmount, 0).toFixed(2)
  );
  const totalProjected = Number(
    monthlyStats.reduce((acc, m) => acc + m.projectedAmount, 0).toFixed(2)
  );
  const pastAndCurrentMonthsCount = monthsList.filter((m) => m.offset <= 0).length || 1;
  const averageMonthlyRealized = Number(
    (totalRealized / pastAndCurrentMonthsCount).toFixed(2)
  );
  const totalCount = monthlyStats.reduce((acc, m) => acc + m.count, 0);

  return {
    monthlyStats,
    totalRealized,
    totalProjected,
    averageMonthlyRealized,
    totalCount,
  };
}

/**
 * Server Action pública para buscar os dados de receita realizada vs projetada
 */
export async function getRevenueAnalyticsAction(): Promise<RevenueAnalyticsResult> {
  try {
    await assertAdminUser();
    const result = await calculateRevenueAnalytics();

    return {
      success: true,
      data: result.monthlyStats,
      totalRealized: result.totalRealized,
      averageMonthlyRealized: result.averageMonthlyRealized,
      totalCount: result.totalCount,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return {
      success: false,
      data: [],
      totalRealized: 0,
      averageMonthlyRealized: 0,
      totalCount: 0,
      error: message,
    };
  }
}
