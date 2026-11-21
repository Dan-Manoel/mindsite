"use client";

import React, { useState } from "react";
import type { MonthlyRealizedRevenue } from "@/app/actions/finance.types";

export interface RealizedRevenueChartProps {
  data?: MonthlyRealizedRevenue[];
  totalRealized?: number;
  totalProjected?: number;
  averageMonthlyRealized?: number;
  mrrTotal?: number;
}

export default function RealizedRevenueChart({
  data = [],
  totalRealized,
  totalProjected,
  averageMonthlyRealized,
  mrrTotal = 0,
}: RealizedRevenueChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const items = data;
  const maxMonth = Math.max(
    ...items.map((i) => Math.max(i.realizedAmount, i.projectedAmount)),
    1
  );

  const computedTotalRealized =
    totalRealized ?? items.reduce((acc, curr) => acc + curr.realizedAmount, 0);
  const computedTotalProjected =
    totalProjected ?? items.reduce((acc, curr) => acc + curr.projectedAmount, 0);
  const computedAverageRealized =
    averageMonthlyRealized ??
    (items.length > 0 ? computedTotalRealized / 7 : 0);

  const overallAchievement =
    computedTotalProjected > 0
      ? ((computedTotalRealized / computedTotalProjected) * 100).toFixed(1)
      : "0.0";

  const formatCurrency = (val: number) =>
    val.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <div
      style={{
        backgroundColor: "var(--base-tint)",
        border: "1px solid var(--st-medium)",
        padding: "3.5rem",
        borderRadius: "0.4rem",
        position: "relative",
      }}
    >
      {/* Cabeçalho do Card */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: "2rem",
          marginBottom: "2.5rem",
        }}
      >
        <div>
          <span
            style={{
              display: "block",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.1rem",
              textTransform: "uppercase",
              color: "var(--accent)",
              fontWeight: 700,
              marginBottom: "0.5rem",
              letterSpacing: "0.08rem",
            }}
          >
            FLUXO DE CAIXA COMPARATIVO (12 MESES)
          </span>
          <h3
            style={{
              fontSize: "2.2rem",
              fontFamily: "var(--_font-default)",
              fontWeight: 700,
              color: "var(--t-bright)",
              margin: 0,
            }}
          >
            Receita Projetada vs. Realizada Líquida (-6M • Atual • +5M)
          </h3>
          <p
            style={{
              fontSize: "1.3rem",
              color: "var(--t-medium)",
              margin: "0.5rem 0 0 0",
            }}
          >
            Comparativo cronológico entre a meta projetada (faturas + parcelas + MRR) e o caixa líquido efetivamente pago por mês de liquidação.
          </p>
        </div>
      </div>

      {/* Cards de Resumo Consolidado no Topo */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: "1.5rem",
          marginBottom: "3rem",
          fontFamily: "var(--_font-accent)",
        }}
      >
        <div
          style={{
            padding: "1.8rem",
            backgroundColor: "var(--base)",
            border: "1px solid var(--st-medium)",
            borderRadius: "0.2rem",
          }}
        >
          <span
            style={{
              display: "block",
              fontSize: "1.05rem",
              textTransform: "uppercase",
              color: "var(--t-muted)",
              marginBottom: "0.5rem",
              letterSpacing: "0.05rem",
            }}
          >
            Projetado / Meta (12 Meses)
          </span>
          <strong style={{ fontSize: "2.2rem", color: "#819ffe", display: "block" }}>
            R$ {formatCurrency(computedTotalProjected)}
          </strong>
          <span style={{ fontSize: "1.1rem", color: "var(--t-muted)" }}>
            MRR ativo: R$ {formatCurrency(mrrTotal)}/mês
          </span>
        </div>

        <div
          style={{
            padding: "1.8rem",
            backgroundColor: "var(--base)",
            border: "1px solid var(--st-medium)",
            borderRadius: "0.2rem",
          }}
        >
          <span
            style={{
              display: "block",
              fontSize: "1.05rem",
              textTransform: "uppercase",
              color: "var(--t-muted)",
              marginBottom: "0.5rem",
              letterSpacing: "0.05rem",
            }}
          >
            Realizado Líquido (Cash-in)
          </span>
          <strong style={{ fontSize: "2.2rem", color: "#10b981", display: "block" }}>
            R$ {formatCurrency(computedTotalRealized)}
          </strong>
          <span style={{ fontSize: "1.1rem", color: "var(--t-muted)" }}>
            Média realizada: R$ {formatCurrency(computedAverageRealized)}/mês
          </span>
        </div>

        <div
          style={{
            padding: "1.8rem",
            backgroundColor: "var(--base)",
            border: "1px solid var(--st-medium)",
            borderRadius: "0.2rem",
          }}
        >
          <span
            style={{
              display: "block",
              fontSize: "1.05rem",
              textTransform: "uppercase",
              color: "var(--t-muted)",
              marginBottom: "0.5rem",
              letterSpacing: "0.05rem",
            }}
          >
            Taxa de Atingimento da Janela
          </span>
          <strong
            style={{
              fontSize: "2.2rem",
              color:
                Number(overallAchievement) >= 100
                  ? "#10b981"
                  : Number(overallAchievement) >= 50
                  ? "#819ffe"
                  : "#f59e0b",
              display: "block",
            }}
          >
            {overallAchievement}%
          </strong>
          <span style={{ fontSize: "1.1rem", color: "var(--t-muted)" }}>
            Realizado ÷ Projetado acumulado
          </span>
        </div>
      </div>

      {/* Renderização do Gráfico de Barras Comparativo */}
      <div style={{ overflowX: "auto", paddingBottom: "1rem" }}>
        <div
          style={{
            minWidth: "820px",
            display: "flex",
            alignItems: "flex-end",
            gap: "1.2rem",
            height: "280px",
            borderBottom: "1px solid var(--st-medium)",
            paddingTop: "4.5rem",
            position: "relative",
          }}
        >
          {items.map((item, idx) => {
            const isHovered = hoveredIdx === idx;
            const isCurrentMonth = idx === 6;
            const projectedHeightPercent =
              item.projectedAmount > 0
                ? Math.max((item.projectedAmount / maxMonth) * 100, 6)
                : 2;
            const realizedHeightPercent =
              item.realizedAmount > 0
                ? Math.max((item.realizedAmount / maxMonth) * 100, 6)
                : 2;

            const achievementPct =
              item.projectedAmount > 0
                ? ((item.realizedAmount / item.projectedAmount) * 100).toFixed(1)
                : item.realizedAmount > 0
                ? "100.0"
                : "0.0";

            const topValue = Math.max(item.realizedAmount, item.projectedAmount);

            return (
              <div
                key={idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  height: "100%",
                  justifyContent: "flex-end",
                  position: "relative",
                  cursor: "pointer",
                }}
              >
                {/* Tooltip interativo detalhado */}
                {isHovered && (
                  <div
                    style={{
                      position: "absolute",
                      bottom: "calc(100% + 10px)",
                      left: "50%",
                      transform: "translateX(-50%)",
                      backgroundColor: "#0d0d12",
                      border: "1px solid var(--accent)",
                      borderRadius: "0.2rem",
                      padding: "1rem 1.4rem",
                      zIndex: 30,
                      pointerEvents: "none",
                      whiteSpace: "nowrap",
                      fontFamily: "var(--_font-accent)",
                    }}
                  >
                    <div
                      style={{
                        fontSize: "1.2rem",
                        fontWeight: 700,
                        color: "#ffffff",
                        marginBottom: "0.4rem",
                        textTransform: "uppercase",
                      }}
                    >
                      {item.monthLabel} {isCurrentMonth ? "• MÊS ATUAL" : idx > 6 ? "• FUTURO" : ""}
                    </div>
                    <div
                      style={{
                        fontSize: "1.1rem",
                        color: "#819ffe",
                        marginBottom: "0.2rem",
                      }}
                    >
                      ■ Projetado / Meta: R$ {formatCurrency(item.projectedAmount)}
                    </div>
                    <div
                      style={{
                        fontSize: "1.1rem",
                        color: "#10b981",
                        marginBottom: "0.2rem",
                      }}
                    >
                      ■ Realizado Líquido: R$ {formatCurrency(item.realizedAmount)}{" "}
                      <span style={{ color: "#9ca3af", fontSize: "1rem" }}>
                        ({item.count} {item.count === 1 ? "fatura" : "faturas"})
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "1.05rem",
                        color:
                          Number(achievementPct) >= 100
                            ? "#10b981"
                            : Number(achievementPct) > 0
                            ? "#f59e0b"
                            : "var(--t-muted)",
                        marginTop: "0.3rem",
                        fontWeight: 700,
                      }}
                    >
                      Atingimento: {achievementPct}%
                    </div>
                  </div>
                )}

                {/* Valor de Referência no Topo da Coluna */}
                <div
                  style={{
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.05rem",
                    fontWeight: 700,
                    color:
                      item.realizedAmount > 0
                        ? "#10b981"
                        : item.projectedAmount > 0
                        ? "#819ffe"
                        : "var(--t-muted)",
                    marginBottom: "0.8rem",
                    whiteSpace: "nowrap",
                  }}
                >
                  {topValue >= 1000
                    ? `R$ ${(topValue / 1000).toFixed(1)}k`
                    : topValue > 0
                    ? `R$ ${topValue.toFixed(0)}`
                    : "R$ 0"}
                </div>

                {/* Par de Barras: Barra 1 (Projetado / Meta) + Barra 2 (Realizado Líquido) */}
                <div
                  style={{
                    width: "100%",
                    maxWidth: "54px",
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: "center",
                    gap: "4px",
                    height: "100%",
                  }}
                >
                  {/* Barra 1: Projetado / Meta */}
                  <div
                    style={{
                      flex: 1,
                      height: `${projectedHeightPercent}%`,
                      backgroundColor:
                        item.projectedAmount > 0
                          ? "rgba(0, 43, 186, 0.28)"
                          : "rgba(129, 159, 254, 0.06)",
                      border:
                        item.projectedAmount > 0
                          ? "1px solid #002bba"
                          : "1px dashed rgba(129, 159, 254, 0.2)",
                      borderRadius: "0.2rem 0.2rem 0 0",
                      transition: "height 0.4s ease",
                    }}
                    title={`${item.monthLabel} - Projetado: R$ ${formatCurrency(item.projectedAmount)}`}
                  />

                  {/* Barra 2: Realizado Líquido */}
                  <div
                    style={{
                      flex: 1,
                      height: `${realizedHeightPercent}%`,
                      backgroundColor:
                        item.realizedAmount > 0
                          ? "#10b981"
                          : "rgba(16, 185, 129, 0.1)",
                      border:
                        item.realizedAmount > 0
                          ? "1px solid #10b981"
                          : "1px solid rgba(16, 185, 129, 0.2)",
                      borderRadius: "0.2rem 0.2rem 0 0",
                      transition: "height 0.4s ease, filter 0.2s ease",
                      filter: isHovered ? "brightness(1.15)" : "none",
                    }}
                    title={`${item.monthLabel} - Realizado: R$ ${formatCurrency(item.realizedAmount)}`}
                  />
                </div>

                {/* Eixo Inferior: Abreviação do Mês */}
                <span
                  style={{
                    marginTop: "1rem",
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.1rem",
                    textTransform: "uppercase",
                    color: isCurrentMonth
                      ? "#819ffe"
                      : isHovered
                      ? "var(--t-bright)"
                      : "var(--t-medium)",
                    fontWeight: isCurrentMonth || isHovered ? 700 : 600,
                    letterSpacing: "0.04rem",
                    borderBottom: isCurrentMonth ? "2px solid var(--accent)" : "none",
                    paddingBottom: isCurrentMonth ? "0.2rem" : 0,
                  }}
                >
                  {item.monthLabel}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Legenda no Rodapé */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "2.5rem",
          marginTop: "2rem",
          fontFamily: "var(--_font-accent)",
          fontSize: "1.2rem",
          color: "var(--t-medium)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
          <span
            style={{
              width: "1.4rem",
              height: "1.4rem",
              backgroundColor: "rgba(0, 43, 186, 0.28)",
              border: "1px solid #002bba",
              borderRadius: "0.2rem",
              display: "inline-block",
            }}
          />
          <span style={{ color: "var(--t-bright)" }}>
            Barra 1: Projetado / Meta (Faturas + Parcelas + Sustentação Ativa)
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.8rem" }}>
          <span
            style={{
              width: "1.4rem",
              height: "1.4rem",
              backgroundColor: "#10b981",
              border: "1px solid #10b981",
              borderRadius: "0.2rem",
              display: "inline-block",
            }}
          />
          <span style={{ color: "var(--t-bright)" }}>
            Barra 2: Realizado Líquido (Faturas Pagas por Mês de Liquidação)
          </span>
        </div>
      </div>
    </div>
  );
}
