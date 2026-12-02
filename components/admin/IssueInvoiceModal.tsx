"use client";

import React, { useState, useTransition } from "react";
import { issueImmediateInvoiceAction } from "@/app/actions/admin";
import type { AsaasBillingType } from "@/lib/payment/asaas";

export interface IssueInvoiceModalInstallment {
  id: string;
  installmentNumber: number;
  description: string;
  amount: number;
  scheduledDate: string;
  projectName: string;
  invoiceNumber?: string | null;
  invoiceStatus?: string | null;
}

export interface IssueInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
  clientLabel: string;
  sustainabilityDetails?: {
    contractId: string;
    planName: string;
    monthlyAmount: number;
  } | null;
  pendingInstallments?: IssueInvoiceModalInstallment[];
  onSuccess: (invoiceNumber: string, message?: string) => void;
  onError: (errorMsg: string) => void;
}

export default function IssueInvoiceModal({
  isOpen,
  onClose,
  userId,
  clientLabel,
  sustainabilityDetails,
  pendingInstallments = [],
  onSuccess,
  onError,
}: IssueInvoiceModalProps) {
  const [isPending, startTransition] = useTransition();

  const [includeSustainability, setIncludeSustainability] = useState<boolean>(
    Boolean(sustainabilityDetails)
  );
  const [selectedInstallmentIds, setSelectedInstallmentIds] = useState<string[]>(
    pendingInstallments.map((inst) => inst.id)
  );
  const [extraDescription, setExtraDescription] = useState("");
  const [extraAmount, setExtraAmount] = useState("");
  const [dueDateOption, setDueDateOption] = useState<"TODAY" | "24H" | "3D" | "CUSTOM">("3D");
  const initialIsOnlySust =
    Boolean(sustainabilityDetails) && pendingInstallments.length === 0;
  const [billingTypeOverride, setBillingTypeOverride] = useState<AsaasBillingType | null>(null);

  const defaultCustomDate = () => {
    const d = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  };

  const [customDueDate, setCustomDueDate] = useState<string>(defaultCustomDate);

  if (!isOpen) return null;

  let calculatedTotal = 0;
  if (includeSustainability && sustainabilityDetails) {
    calculatedTotal += Number(sustainabilityDetails.monthlyAmount) || 0;
  }
  for (const inst of pendingInstallments) {
    if (selectedInstallmentIds.includes(inst.id)) {
      calculatedTotal += Number(inst.amount) || 0;
    }
  }
  const exVal = parseFloat(extraAmount) || 0;
  if (exVal > 0) {
    calculatedTotal += exVal;
  }

  const isOnlySustainabilitySelected =
    includeSustainability &&
    Boolean(sustainabilityDetails) &&
    selectedInstallmentIds.length === 0 &&
    exVal <= 0;

  const suggestedBillingType: AsaasBillingType =
    isOnlySustainabilitySelected || initialIsOnlySust && selectedInstallmentIds.length === 0 && exVal <= 0 && includeSustainability
      ? "BOLETO"
      : "UNDEFINED";

  const activeBillingType: AsaasBillingType =
    billingTypeOverride ?? suggestedBillingType;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const items: Array<{ description: string; amount: number; installmentId?: string }> = [];

    if (includeSustainability && sustainabilityDetails) {
      items.push({
        description: `Sustentação Mensal (${sustainabilityDetails.planName})`,
        amount: Number(sustainabilityDetails.monthlyAmount),
      });
    }

    for (const inst of pendingInstallments) {
      if (selectedInstallmentIds.includes(inst.id)) {
        items.push({
          description: `${inst.projectName} - ${inst.description}`,
          amount: Number(inst.amount),
          installmentId: inst.id,
        });
      }
    }

    if (exVal > 0) {
      if (!extraDescription.trim()) {
        onError("Informe a descrição do serviço ou taxa extra.");
        return;
      }
      items.push({
        description: extraDescription.trim(),
        amount: exVal,
      });
    }

    if (items.length === 0) {
      onError("Selecione ao menos uma parcela, sustentação ou preencha um serviço extra para emitir a fatura.");
      return;
    }

    if (dueDateOption === "CUSTOM" && !customDueDate) {
      onError("Selecione a data específica de vencimento no calendário.");
      return;
    }

    startTransition(async () => {
      const res = await issueImmediateInvoiceAction({
        userId,
        items,
        dueDateOption,
        customDueDate: dueDateOption === "CUSTOM" ? customDueDate : undefined,
        billingType: activeBillingType,
      });

      if (res.success && res.invoiceNumber) {
        onSuccess(res.invoiceNumber, res.message);
        onClose();
      } else {
        onError(res.error || "Erro ao emitir fatura imediata.");
      }
    });
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        backgroundColor: "rgba(0,0,0,0.85)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
      }}
    >
      <div
        style={{
          backgroundColor: "var(--base-tint)",
          border: "1px solid var(--st-medium)",
          maxWidth: "660px",
          width: "100%",
          padding: "3.5rem",
          borderRadius: "0.4rem",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "0.8rem",
          }}
        >
          <h3
            style={{
              fontSize: "2.2rem",
              fontFamily: "var(--_font-default)",
              fontWeight: 700,
              color: "var(--t-bright)",
              margin: 0,
            }}
          >
            ⚡ Emitir Cobrança Avulsa Imediata
          </h3>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "var(--t-muted)",
              fontSize: "2rem",
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ fontSize: "1.3rem", color: "var(--t-medium)", margin: "0 0 2rem 0" }}>
          Emissão avulsa imediata fora do ciclo mensal (ex: sinal ou entrada de projeto novo) para{" "}
          <strong style={{ color: "var(--t-bright)" }}>{clientLabel}</strong>. Gera cobrança oficial no Asaas (Boleto DDA + Pix + Cartão) e envia o e-mail transacional.
        </p>

        <form
          onSubmit={handleSubmit}
          className="form"
          style={{ display: "flex", flexDirection: "column", gap: "2rem" }}
        >
          {/* 1. Sustentação Ativa */}
          {sustainabilityDetails ? (
            <div
              style={{
                padding: "1.5rem",
                backgroundColor: "var(--base)",
                border: "1px solid var(--st-medium)",
                borderRadius: "0.2rem",
              }}
            >
              <span
                style={{
                  display: "block",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.1rem",
                  textTransform: "uppercase",
                  color: "var(--t-muted)",
                  marginBottom: "1rem",
                  fontWeight: 700,
                }}
              >
                1. Plano de Sustentação Ativo
              </span>
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "1.2rem",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={includeSustainability}
                  onChange={(e) => setIncludeSustainability(e.target.checked)}
                  style={{
                    width: "1.8rem",
                    height: "1.8rem",
                    accentColor: "var(--accent)",
                  }}
                />
                <div style={{ flex: 1 }}>
                  <strong
                    style={{
                      display: "block",
                      color: "var(--t-bright)",
                      fontSize: "1.3rem",
                      fontFamily: "var(--_font-accent)",
                    }}
                  >
                    Sustentação Mensal ({sustainabilityDetails.planName})
                  </strong>
                  <span
                    style={{
                      fontSize: "1.1rem",
                      color: "var(--t-muted)",
                      fontFamily: "var(--_font-accent)",
                    }}
                  >
                    Cobrança mensal fixa recorrente
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.4rem",
                    fontWeight: 700,
                    color: "var(--accent)",
                  }}
                >
                  R$ {Number(sustainabilityDetails.monthlyAmount).toFixed(2).replace(".", ",")}
                </span>
              </label>
            </div>
          ) : (
            <div
              style={{
                padding: "1.5rem",
                backgroundColor: "var(--base)",
                border: "1px dashed var(--st-medium)",
                borderRadius: "0.2rem",
                color: "var(--t-muted)",
                fontSize: "1.2rem",
                fontFamily: "var(--_font-accent)",
              }}
            >
              1. Cliente não possui plano de sustentação ativo.
            </div>
          )}

          {/* 2. Parcelas de Implantação / Setup */}
          <div
            style={{
              padding: "1.5rem",
              backgroundColor: "var(--base)",
              border: "1px solid var(--st-medium)",
              borderRadius: "0.2rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
                marginBottom: "1rem",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.1rem",
                  textTransform: "uppercase",
                  color: "var(--t-muted)",
                  fontWeight: 700,
                }}
              >
                2. Parcelas de Implantação / Setup ({pendingInstallments.length})
              </span>

              {pendingInstallments.length > 0 && (
                <div style={{ display: "flex", gap: "0.8rem" }}>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedInstallmentIds(pendingInstallments.map((i) => i.id))
                    }
                    style={{
                      background: "none",
                      border: "none",
                      color: "#819ffe",
                      fontSize: "1.1rem",
                      fontFamily: "var(--_font-accent)",
                      cursor: "pointer",
                      textDecoration: "underline",
                      padding: 0,
                    }}
                  >
                    Marcar todas
                  </button>
                  <span style={{ color: "var(--st-medium)" }}>|</span>
                  <button
                    type="button"
                    onClick={() => setSelectedInstallmentIds([])}
                    style={{
                      background: "none",
                      border: "none",
                      color: "var(--t-muted)",
                      fontSize: "1.1rem",
                      fontFamily: "var(--_font-accent)",
                      cursor: "pointer",
                      textDecoration: "underline",
                      padding: 0,
                    }}
                  >
                    Desmarcar todas
                  </button>
                </div>
              )}
            </div>

            {pendingInstallments.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                {pendingInstallments.map((inst) => {
                  const isChecked = selectedInstallmentIds.includes(inst.id);
                  return (
                    <label
                      key={inst.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "1.2rem",
                        cursor: "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedInstallmentIds((prev) => [...prev, inst.id]);
                          } else {
                            setSelectedInstallmentIds((prev) =>
                              prev.filter((id) => id !== inst.id)
                            );
                          }
                        }}
                        style={{
                          width: "1.8rem",
                          height: "1.8rem",
                          accentColor: "var(--accent)",
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.8rem",
                            marginBottom: "0.3rem",
                            flexWrap: "wrap",
                          }}
                        >
                          <strong style={{ color: "var(--t-bright)", fontSize: "1.3rem" }}>
                            {inst.description}
                          </strong>
                          <span style={{ fontSize: "1.1rem", color: "var(--t-muted)" }}>
                            ({inst.projectName})
                          </span>
                          {inst.invoiceNumber ? (
                            <span
                              style={{
                                fontFamily: "var(--_font-mono, monospace)",
                                fontSize: "1.05rem",
                                fontWeight: 700,
                                color: "var(--accent)",
                                backgroundColor: "rgba(0, 43, 186, 0.08)",
                                border: "1px solid rgba(0, 43, 186, 0.25)",
                                padding: "0.1rem 0.6rem",
                                borderRadius: "0.2rem",
                              }}
                            >
                              [ #{inst.invoiceNumber} ]
                            </span>
                          ) : (
                            <span
                              style={{
                                fontFamily: "var(--_font-mono, monospace)",
                                fontSize: "1rem",
                                color: "var(--t-muted)",
                                backgroundColor: "rgba(255, 255, 255, 0.05)",
                                border: "1px solid var(--st-medium)",
                                padding: "0.1rem 0.5rem",
                                borderRadius: "0.2rem",
                              }}
                            >
                              #AGENDADO
                            </span>
                          )}
                        </div>
                        <span style={{ fontSize: "1.1rem", color: "var(--t-muted)" }}>
                          Previsto para:{" "}
                          {new Date(inst.scheduledDate).toLocaleDateString("pt-BR", {
                            timeZone: "America/Sao_Paulo",
                          })}
                        </span>
                      </div>
                      <span
                        style={{
                          fontFamily: "var(--_font-accent)",
                          fontSize: "1.4rem",
                          fontWeight: 700,
                          color: "var(--t-bright)",
                        }}
                      >
                        R$ {Number(inst.amount).toFixed(2).replace(".", ",")}
                      </span>
                    </label>
                  );
                })}
              </div>
            ) : (
              <span
                style={{
                  fontSize: "1.2rem",
                  color: "var(--t-muted)",
                  fontFamily: "var(--_font-accent)",
                }}
              >
                Nenhuma parcela de implantação em aberto para este cliente.
              </span>
            )}
          </div>

          {/* 3. Serviço ou Taxa Extra (Opcional / Avulso) */}
          <div
            style={{
              padding: "1.5rem",
              backgroundColor: "var(--base)",
              border: "1px solid var(--st-medium)",
              borderRadius: "0.2rem",
            }}
          >
            <span
              style={{
                display: "block",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.1rem",
                textTransform: "uppercase",
                color: "var(--t-muted)",
                marginBottom: "1rem",
                fontWeight: 700,
              }}
            >
              3. Adicionar Serviço ou Taxa Extra (Opcional)
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "1.2rem" }}>
              <input
                type="text"
                placeholder="Ex: Landing Page Extra, Integração, Cobrança Avulsa..."
                value={extraDescription}
                onChange={(e) => setExtraDescription(e.target.value)}
                style={{
                  height: "4.2rem",
                  padding: "0 1.2rem",
                  backgroundColor: "var(--base-tint)",
                  border: "1px solid var(--st-medium)",
                  color: "var(--t-bright)",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.2rem",
                  outline: "none",
                }}
              />
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="R$ 0,00"
                value={extraAmount}
                onChange={(e) => setExtraAmount(e.target.value)}
                style={{
                  height: "4.2rem",
                  padding: "0 1.2rem",
                  backgroundColor: "var(--base-tint)",
                  border: "1px solid var(--st-medium)",
                  color: "var(--t-bright)",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.3rem",
                  outline: "none",
                }}
              />
            </div>
          </div>

          {/* 4. Modalidade de Cobrança Asaas */}
          <div
            style={{
              padding: "1.5rem",
              backgroundColor: "var(--base)",
              border: "1px solid var(--st-medium)",
              borderRadius: "0.2rem",
            }}
          >
            <span
              style={{
                display: "block",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.1rem",
                textTransform: "uppercase",
                color: "var(--t-muted)",
                marginBottom: "1rem",
                fontWeight: 700,
              }}
            >
              4. Modalidade de Pagamento (Asaas)
            </span>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              {[
                {
                  id: "UNDEFINED" as const,
                  title: "Pix, Cartão ou Boleto",
                  subtitle: "Cliente escolhe no checkout",
                },
                {
                  id: "BOLETO" as const,
                  title: "Boleto Registrado + Pix",
                  subtitle: "Ativa DDA automático no banco",
                },
              ].map((mode) => {
                const selected = activeBillingType === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setBillingTypeOverride(mode.id)}
                    style={{
                      textAlign: "left",
                      padding: "1.2rem 1.4rem",
                      border: `1px solid ${selected ? "var(--accent)" : "var(--st-medium)"}`,
                      backgroundColor: selected
                        ? "rgba(0, 43, 186, 0.14)"
                        : "var(--base-tint)",
                      color: "var(--t-bright)",
                      borderRadius: "0.2rem",
                      cursor: "pointer",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.3rem",
                    }}
                  >
                    <strong
                      style={{
                        fontFamily: "var(--_font-accent)",
                        fontSize: "1.2rem",
                        color: selected ? "var(--accent)" : "var(--t-bright)",
                      }}
                    >
                      {selected ? "● " : "○ "}
                      {mode.title}
                    </strong>
                    <span
                      style={{
                        fontFamily: "var(--_font-accent)",
                        fontSize: "1.05rem",
                        color: "var(--t-muted)",
                      }}
                    >
                      {mode.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
            {isOnlySustainabilitySelected && !billingTypeOverride && (
              <span
                style={{
                  display: "block",
                  marginTop: "0.8rem",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.05rem",
                  color: "#10b981",
                }}
              >
                Sugestão automática: Boleto Registrado + Pix (DDA) selecionado para sustentação mensal.
              </span>
            )}
          </div>

          {/* 5. Opções Rápidas de Vencimento + Calendário Customizado */}
          <div>
            <label
              style={{
                display: "block",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.1rem",
                textTransform: "uppercase",
                color: "var(--t-medium)",
                marginBottom: "0.8rem",
                fontWeight: 700,
              }}
            >
              Opções Rápidas de Vencimento
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "1rem" }}>
              {[
                { id: "TODAY" as const, label: "Hoje" },
                { id: "24H" as const, label: "Em 24h" },
                { id: "3D" as const, label: "Em 3 dias" },
                { id: "CUSTOM" as const, label: "📅 Data Específica" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDueDateOption(opt.id)}
                  style={{
                    height: "4.2rem",
                    padding: "0 0.6rem",
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.15rem",
                    border: `1px solid ${
                      dueDateOption === opt.id ? "var(--accent)" : "var(--st-medium)"
                    }`,
                    backgroundColor:
                      dueDateOption === opt.id ? "var(--accent)" : "var(--base)",
                    color: dueDateOption === opt.id ? "#ffffff" : "var(--t-bright)",
                    borderRadius: "0.2rem",
                    cursor: "pointer",
                    fontWeight: 600,
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {dueDateOption === "CUSTOM" && (
              <div
                style={{
                  marginTop: "1.2rem",
                  padding: "1.4rem",
                  backgroundColor: "var(--base)",
                  border: "1px solid var(--accent)",
                  borderRadius: "0.2rem",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "1.5rem",
                  flexWrap: "wrap",
                }}
              >
                <span
                  style={{
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.2rem",
                    color: "var(--t-bright)",
                    fontWeight: 600,
                  }}
                >
                  📅 Selecione a Data de Vencimento no Calendário:
                </span>
                <input
                  type="date"
                  required
                  value={customDueDate}
                  onChange={(e) => setCustomDueDate(e.target.value)}
                  style={{
                    height: "4rem",
                    padding: "0 1.2rem",
                    backgroundColor: "var(--base-tint)",
                    border: "1px solid var(--st-medium)",
                    color: "var(--t-bright)",
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.3rem",
                    borderRadius: "0.2rem",
                    outline: "none",
                  }}
                />
              </div>
            )}
          </div>

          {/* Total Consolidado */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "1.5rem 2rem",
              backgroundColor: "var(--base)",
              border: "1px dashed var(--accent)",
              borderRadius: "0.4rem",
            }}
          >
            <span
              style={{
                fontFamily: "var(--_font-accent)",
                fontSize: "1.3rem",
                color: "var(--t-bright)",
                textTransform: "uppercase",
                fontWeight: 700,
              }}
            >
              Total Consolidado da Fatura:
            </span>
            <strong
              style={{
                fontFamily: "var(--_font-accent)",
                fontSize: "2.4rem",
                color: "var(--accent)",
              }}
            >
              R$ {calculatedTotal.toFixed(2).replace(".", ",")}
            </strong>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "1.5rem",
              marginTop: "0.5rem",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "1rem 2rem",
                background: "none",
                border: "none",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.3rem",
                color: "var(--t-medium)",
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="btn btn-default-icon btn-default-accent"
              style={{
                height: "4.8rem",
                padding: "0.4rem 0.4rem 0.4rem 2rem",
                fontSize: "1.3rem",
              }}
            >
              <span className="btn-caption">
                {isPending ? "Processando..." : "Gerar Link & Enviar E-mail"}
              </span>
              <i className="btn-icon" style={{ width: "3.4rem", height: "3.4rem" }}>
                ✓
              </i>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
