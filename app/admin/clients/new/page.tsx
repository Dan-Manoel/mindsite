"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClientWithProjectsAction } from "@/app/actions/adminClients";
import type { ProjectInputDTO } from "@/app/actions/adminClients.types";
import { signOut } from "@/app/actions/auth";
import { isValidDocument, maskDocument } from "@/lib/validators";

export default function NewClientPage() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [primaryEmail, setPrimaryEmail] = useState("");
  const [secondaryEmail, setSecondaryEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [document, setDocument] = useState("");
  const [address, setAddress] = useState("");
  const [billingDay, setBillingDay] = useState<number>(5);
  const [autentiqueDocId, setAutentiqueDocId] = useState("");

  const currentBrasiliaMonth = () =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
    })
      .format(new Date())
      .slice(0, 7);

  const [installmentGenConfig, setInstallmentGenConfig] = useState<
    Record<number, { startMonth: string; count: number }>
  >({});

  const buildScheduledDateForMonth = (monthStr: string, day: number): string => {
    const safeDay = Math.min(Math.max(Math.floor(day) || 5, 1), 28);
    return `${monthStr}-${String(safeDay).padStart(2, "0")}`;
  };

  const addMonthsToMonthStr = (monthStr: string, offset: number): string => {
    const [y, m] = monthStr.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + offset, 15, 12, 0, 0));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  };

  const generateInstallmentsByMonth = (projectIndex: number) => {
    const cfg = installmentGenConfig[projectIndex] || {
      startMonth: currentBrasiliaMonth(),
      count: 3,
    };
    const count = Math.min(Math.max(Math.floor(cfg.count) || 1, 1), 36);
    const startMonth = /^\d{4}-\d{2}$/.test(cfg.startMonth)
      ? cfg.startMonth
      : currentBrasiliaMonth();

    setProjects((prev) => {
      const copy = [...prev];
      const totalSetup = Number(copy[projectIndex].setupAmount) || 0;
      const baseCents = Math.floor(Math.round(totalSetup * 100) / count);
      const remainderCents = Math.round(totalSetup * 100) - baseCents * count;

      const generated = Array.from({ length: count }, (_, idx) => {
        const monthStr = addMonthsToMonthStr(startMonth, idx);
        const amountCents = baseCents + (idx === 0 ? remainderCents : 0);
        return {
          amount: Number((amountCents / 100).toFixed(2)),
          billingMonth: monthStr,
          scheduledDate: buildScheduledDateForMonth(monthStr, billingDay),
          description: `Parcela ${idx + 1}/${count}`,
        };
      });

      copy[projectIndex] = {
        ...copy[projectIndex],
        installments: generated,
      };
      return copy;
    });
  };

  const [projects, setProjects] = useState<ProjectInputDTO[]>([
    {
      name: "",
      domain: "",
      setupAmount: 0,
      installments: [],
      sustainabilityPlan: "DEVELOPMENT",
      sustainabilityStartDate: new Date().toISOString().split("T")[0],
    },
  ]);

  const addProject = () => {
    setProjects((prev) => [
      ...prev,
      {
        name: "",
        domain: "",
        setupAmount: 0,
        installments: [],
        sustainabilityPlan: "NONE",
        sustainabilityStartDate: new Date().toISOString().split("T")[0],
      },
    ]);
  };

  const removeProject = (index: number) => {
    if (projects.length === 1) return;
    setProjects((prev) => prev.filter((_, i) => i !== index));
  };

  const updateProject = <K extends keyof ProjectInputDTO>(index: number, field: K, value: ProjectInputDTO[K]) => {
    setProjects((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const addInstallment = (projectIndex: number) => {
    setProjects((prev) => {
      const copy = [...prev];
      const currentInst = copy[projectIndex].installments;
      const totalSetup = copy[projectIndex].setupAmount;
      const currentAllocated = currentInst.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
      const remaining = Math.max(0, totalSetup - currentAllocated);
      const nextNum = currentInst.length + 1;
      const baseMonth =
        currentInst.length > 0 && currentInst[currentInst.length - 1].scheduledDate
          ? addMonthsToMonthStr(currentInst[currentInst.length - 1].scheduledDate.slice(0, 7), 1)
          : currentBrasiliaMonth();

      copy[projectIndex].installments = [
        ...currentInst,
        {
          amount: remaining,
          billingMonth: baseMonth,
          scheduledDate: buildScheduledDateForMonth(baseMonth, billingDay),
          description: nextNum === 1 ? "Entrada" : `Parcela ${nextNum}`,
        },
      ];
      return copy;
    });
  };

  const removeInstallment = (projectIndex: number, installmentIndex: number) => {
    setProjects((prev) => {
      const copy = [...prev];
      copy[projectIndex].installments = copy[projectIndex].installments.filter((_, i) => i !== installmentIndex);
      return copy;
    });
  };

  const updateInstallment = (
    projectIndex: number,
    installmentIndex: number,
    field: "amount" | "scheduledDate" | "description",
    value: string | number
  ) => {
    setProjects((prev) => {
      const copy = [...prev];
      const instCopy = [...copy[projectIndex].installments];
      instCopy[installmentIndex] = {
        ...instCopy[installmentIndex],
        [field]: field === "amount" ? (value === "" ? 0 : parseFloat(String(value)) || 0) : value,
        ...(field === "scheduledDate" && typeof value === "string" && /^\d{4}-\d{2}/.test(value)
          ? { billingMonth: value.slice(0, 7) }
          : {}),
      };
      copy[projectIndex].installments = instCopy;
      return copy;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!primaryEmail || !fullName) {
      setErrorMsg("Preencha Nome Completo e E-mail Principal.");
      return;
    }

    if (document && !isValidDocument(document)) {
      setErrorMsg("O CPF ou CNPJ informado é inválido. Verifique os dígitos verificadores.");
      return;
    }

    for (const proj of projects) {
      if (proj.setupAmount > 0) {
        const sum = proj.installments.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
        const diff = Math.round((proj.setupAmount - sum) * 100) / 100;
        if (diff !== 0) {
          setErrorMsg(
            `Ajuste as parcelas de "${proj.name || "Projeto"}": faltam R$ ${diff.toFixed(2)} para atingir o valor total de R$ ${proj.setupAmount.toFixed(2)}.`
          );
          return;
        }
      }
    }

    startTransition(async () => {
      const res = await createClientWithProjectsAction({
        fullName,
        companyName,
        primaryEmail,
        secondaryEmail,
        phone,
        document,
        address,
        billingDay: Math.min(Math.max(Math.floor(billingDay) || 5, 1), 28),
        autentiqueDocId: autentiqueDocId.trim() || undefined,
        projects,
      });

      if (res.success) {
        alert("Cliente cadastrado com sucesso!");
        router.push("/admin/clients");
      } else {
        setErrorMsg(res.error || "Falha ao cadastrar cliente.");
      }
    });
  };

  return (
    <main className="mxd-page-content inner-page-content" style={{ minHeight: "100vh", backgroundColor: "var(--base)", paddingBottom: "10rem" }}>
      <div className="mxd-container grid-l-container" style={{ maxWidth: "1000px" }}>
        <div className="mxd-block" style={{ paddingTop: "4rem", paddingBottom: "2.5rem", borderBottom: "1px solid var(--st-medium)", marginBottom: "4rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "2rem" }}>
            <div>
              <Link
                href="/admin/dashboard"
                className="tag tag-s tag-medium"
                style={{
                  color: "var(--accent)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  marginBottom: "0.5rem",
                  textDecoration: "none",
                  fontWeight: 700,
                }}
              >
                ← DASHBOARD // Clientes
              </Link>
              <h1 style={{ fontSize: "clamp(2.4rem, 3vw, 3.8rem)", fontWeight: 700, margin: 0, color: "var(--t-bright)" }}>
                Novo Cadastro de Cliente
              </h1>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "1.2rem" }}>
              <Link className="btn btn-line-icon btn-line-icon-small btn-line-medium slide-left" href="/admin/clients">
                <span className="btn-caption" style={{ fontSize: "1.3rem" }}>Ver Lista de Clientes</span>
              </Link>
              <form action={signOut}>
                <button
                  type="submit"
                  className="btn btn-line-icon btn-line-icon-small btn-line-medium slide-left"
                  style={{ height: "4.4rem", padding: "0 1.6rem", fontSize: "1.3rem" }}
                >
                  <span className="btn-caption">Sair [→</span>
                </button>
              </form>
            </div>
          </div>
        </div>

        {errorMsg && (
          <div style={{ padding: "1.5rem", backgroundColor: "rgba(239, 68, 68, 0.1)", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#ef4444", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", borderRadius: "0.2rem", marginBottom: "3rem" }}>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form" style={{ display: "flex", flexDirection: "column", gap: "4rem" }}>
          <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", padding: "3.5rem", borderRadius: "0.4rem" }}>
            <h3 style={{ fontSize: "1.8rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: "0 0 2rem 0" }}>
              1. Identificação & Credenciais
            </h3>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "2rem" }}>
              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ex: Camila Dias"
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  Empresa / Razão Social
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Ex: Home Care Cuidando com Amor"
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  E-mail Principal (Login) *
                </label>
                <input
                  type="email"
                  required
                  value={primaryEmail}
                  onChange={(e) => setPrimaryEmail(e.target.value)}
                  placeholder="contato@empresa.com.br"
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  E-mail Secundário (Backup/Contingência)
                </label>
                <input
                  type="email"
                  value={secondaryEmail}
                  onChange={(e) => setSecondaryEmail(e.target.value)}
                  placeholder="pessoal@gmail.com"
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  Definição de Senha (Ativação Segura)
                </label>
                <div style={{ minHeight: "4.5rem", padding: "1rem 1.4rem", backgroundColor: "var(--base)", border: "1px dashed var(--accent)", color: "var(--t-medium)", fontFamily: "var(--_font-accent)", fontSize: "1.15rem", lineHeight: 1.45, display: "flex", alignItems: "center" }}>
                  Link único válido por 72h será enviado por e-mail para o cliente definir sua própria senha.
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  CPF ou CNPJ (com validação)
                </label>
                <input
                  type="text"
                  value={document}
                  onChange={(e) => setDocument(maskDocument(e.target.value))}
                  placeholder="000.000.000-00 ou 00.000.000/0001-00"
                  style={{
                    width: "100%",
                    height: "4.5rem",
                    padding: "0 1.5rem",
                    backgroundColor: "var(--base)",
                    border: `1px solid ${document && !isValidDocument(document) ? "#ef4444" : "var(--st-medium)"}`,
                    color: "var(--t-bright)",
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.3rem",
                    outline: "none",
                  }}
                />
                {document && !isValidDocument(document) && (
                  <span style={{ color: "#ef4444", fontSize: "1rem", display: "block", marginTop: "0.4rem" }}>
                    Documento inválido
                  </span>
                )}
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  Endereço
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Rua, número, bairro, cidade - UF"
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  Dia de Vencimento Mensal (1 a 28) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={28}
                  required
                  value={billingDay}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    setBillingDay(Number.isFinite(parsed) ? Math.min(Math.max(parsed, 1), 28) : 5);
                  }}
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--accent)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.4rem", fontWeight: 700, outline: "none" }}
                />
                <span style={{ display: "block", marginTop: "0.4rem", fontSize: "1.05rem", color: "var(--t-muted)", fontFamily: "var(--_font-accent)" }}>
                  Todas as faturas mensais consolidadas vencem neste dia fixo.
                </span>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <label
                  htmlFor="autentiqueDocId"
                  style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}
                >
                  ID do Documento no Autentique (Contrato Digital)
                </label>
                <input
                  id="autentiqueDocId"
                  type="text"
                  value={autentiqueDocId}
                  onChange={(e) => setAutentiqueDocId(e.target.value)}
                  placeholder="Ex: c7a9e34b-1234-5678-9abc-def012345678"
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
                <span style={{ display: "block", marginTop: "0.6rem", fontSize: "1.15rem", lineHeight: 1.45, color: "var(--t-muted)", fontFamily: "var(--_font-accent)" }}>
                  Opcional. Se preenchido agora, o link de assinatura digital já será incluído no e-mail de boas-vindas. Se deixar em branco, você poderá vincular depois na edição do cliente.
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "3rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: "2rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: 0 }}>
                2. Projetos & Condições Comerciais
              </h3>
              <button
                type="button"
                onClick={addProject}
                className="btn btn-default-icon btn-default-accent"
                style={{ height: "4rem", padding: "0.4rem 0.4rem 0.4rem 1.4rem", fontSize: "1.2rem" }}
              >
                <span className="btn-caption">+ Adicionar Projeto</span>
              </button>
            </div>

            {projects.map((proj, pIdx) => {
              const allocated = proj.installments.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
              const remaining = Math.round((proj.setupAmount - allocated) * 100) / 100;
              const isMatch = Math.abs(remaining) === 0;

              return (
                <div key={pIdx} style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", padding: "3.5rem", borderRadius: "0.4rem", position: "relative" }}>
                  {projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeProject(pIdx)}
                      style={{ position: "absolute", top: "2rem", right: "2rem", background: "none", border: "none", color: "#ef4444", fontFamily: "var(--_font-accent)", fontSize: "1.2rem", cursor: "pointer" }}
                    >
                      ✕ Remover Projeto
                    </button>
                  )}

                  <h4 style={{ fontSize: "1.6rem", fontWeight: 700, color: "var(--accent)", margin: "0 0 2rem 0", fontFamily: "var(--_font-accent)" }}>
                    Projeto #{pIdx + 1}
                  </h4>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem", marginBottom: "2.5rem" }}>
                    <div>
                      <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                        Nome do Projeto *
                      </label>
                      <input
                        type="text"
                        required
                        value={proj.name}
                        onChange={(e) => updateProject(pIdx, "name", e.target.value)}
                        placeholder="Ex: Landing Page Institucional"
                        style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                        Domínio
                      </label>
                      <input
                        type="text"
                        value={proj.domain}
                        onChange={(e) => updateProject(pIdx, "domain", e.target.value)}
                        placeholder="Ex: clinicacamila.com.br"
                        style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                      />
                    </div>
                  </div>

                  {/* Bloco de Setup com correção do zero e contagem regressiva */}
                  <div style={{ backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", padding: "2.5rem", borderRadius: "0.2rem", marginBottom: "2.5rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                      <div>
                        <strong style={{ fontSize: "1.4rem", color: "var(--t-bright)", display: "block" }}>
                          Custo de Implantação / Setup
                        </strong>
                        <span style={{ fontSize: "1.2rem", color: "var(--t-muted)" }}>
                          Defina o total e registre as parcelas correspondentes.
                        </span>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                        <span style={{ fontFamily: "var(--_font-accent)", fontSize: "1.2rem", color: "var(--t-medium)" }}>
                          Valor Total R$:
                        </span>
                        <input
                          type="number"
                          step="0.01"
                          value={proj.setupAmount === 0 ? "" : proj.setupAmount}
                          onChange={(e) => updateProject(pIdx, "setupAmount", e.target.value === "" ? 0 : parseFloat(e.target.value) || 0)}
                          placeholder="0,00"
                          style={{ width: "160px", height: "4rem", padding: "0 1rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.4rem", fontWeight: 700 }}
                        />
                      </div>
                    </div>

                    <div style={{ borderTop: "1px dashed var(--st-medium)", paddingTop: "1.5rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
                          <span style={{ fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-muted)" }}>
                            Parcelas ({proj.installments.length})
                          </span>
                          {/* Badge de Balanço Matemático */}
                          {proj.setupAmount > 0 && (
                            <span
                              style={{
                                fontFamily: "var(--_font-accent)",
                                fontSize: "1.1rem",
                                padding: "0.3rem 0.8rem",
                                borderRadius: "0.2rem",
                                backgroundColor: isMatch ? "rgba(16, 185, 129, 0.1)" : remaining > 0 ? "rgba(245, 158, 11, 0.1)" : "rgba(239, 68, 68, 0.1)",
                                color: isMatch ? "#10b981" : remaining > 0 ? "#f59e0b" : "#ef4444",
                                border: `1px solid ${isMatch ? "rgba(16, 185, 129, 0.3)" : remaining > 0 ? "rgba(245, 158, 11, 0.3)" : "rgba(239, 68, 68, 0.3)"}`,
                              }}
                            >
                              {isMatch
                                ? "✓ Total Totalmente Definido"
                                : remaining > 0
                                ? `Parcelas a definir: R$ ${remaining.toFixed(2).replace(".", ",")}`
                                : `Excedido em R$ ${Math.abs(remaining).toFixed(2).replace(".", ",")}`}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => addInstallment(pIdx)}
                          style={{ padding: "0.5rem 1rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", cursor: "pointer" }}
                        >
                          + Adicionar Parcela / Balão
                        </button>
                      </div>

                      {/* Gerador Rápido por Mês Inicial (alinhado ao dia fixo do cliente) */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "1rem",
                          padding: "1.2rem 1.4rem",
                          backgroundColor: "var(--base-tint)",
                          border: "1px solid var(--st-medium)",
                          borderRadius: "0.2rem",
                          marginBottom: "1.5rem",
                        }}
                      >
                        <span style={{ fontFamily: "var(--_font-accent)", fontSize: "1.1rem", color: "var(--t-medium)", fontWeight: 600 }}>
                          Gerar parcelas no dia {billingDay}:
                        </span>
                        <input
                          type="month"
                          value={installmentGenConfig[pIdx]?.startMonth || currentBrasiliaMonth()}
                          onChange={(e) =>
                            setInstallmentGenConfig((prev) => ({
                              ...prev,
                              [pIdx]: {
                                startMonth: e.target.value,
                                count: prev[pIdx]?.count || 3,
                              },
                            }))
                          }
                          style={{ height: "3.6rem", padding: "0 1rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem" }}
                        />
                        <input
                          type="number"
                          min={1}
                          max={36}
                          value={installmentGenConfig[pIdx]?.count ?? 3}
                          onChange={(e) =>
                            setInstallmentGenConfig((prev) => ({
                              ...prev,
                              [pIdx]: {
                                startMonth: prev[pIdx]?.startMonth || currentBrasiliaMonth(),
                                count: parseInt(e.target.value, 10) || 1,
                              },
                            }))
                          }
                          placeholder="Qtd"
                          style={{ width: "80px", height: "3.6rem", padding: "0 1rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem" }}
                        />
                        <button
                          type="button"
                          onClick={() => generateInstallmentsByMonth(pIdx)}
                          style={{
                            height: "3.6rem",
                            padding: "0 1.4rem",
                            backgroundColor: "var(--accent)",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "0.2rem",
                            fontFamily: "var(--_font-accent)",
                            fontSize: "1.15rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Gerar Parcelas
                        </button>
                      </div>

                      {proj.installments.map((inst, iIdx) => (
                        <div key={iIdx} style={{ display: "grid", gridTemplateColumns: "1fr 140px 160px 40px", gap: "1rem", alignItems: "center", marginBottom: "1rem" }}>
                          <input
                            type="text"
                            value={inst.description}
                            onChange={(e) => updateInstallment(pIdx, iIdx, "description", e.target.value)}
                            placeholder="Descrição"
                            style={{ height: "4rem", padding: "0 1rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem" }}
                          />
                          <input
                            type="number"
                            step="0.01"
                            value={inst.amount === 0 ? "" : inst.amount}
                            onChange={(e) => updateInstallment(pIdx, iIdx, "amount", e.target.value)}
                            placeholder="0,00"
                            style={{ height: "4rem", padding: "0 1rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem" }}
                          />
                          <input
                            type="date"
                            value={inst.scheduledDate}
                            onChange={(e) => updateInstallment(pIdx, iIdx, "scheduledDate", e.target.value)}
                            style={{ height: "4rem", padding: "0 1rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem" }}
                          />
                          <button
                            type="button"
                            onClick={() => removeInstallment(pIdx, iIdx)}
                            style={{ height: "4rem", backgroundColor: "transparent", border: "1px solid rgba(239, 68, 68, 0.3)", color: "#ef4444", cursor: "pointer" }}
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: proj.sustainabilityPlan === "CUSTOM" ? "1.5fr 1fr 1fr" : "1fr 1fr", gap: "2rem" }}>
                    <div>
                      <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                        Plano de Sustentação Mensal
                      </label>
                      <select
                        value={proj.sustainabilityPlan}
                        onChange={(e) => updateProject(pIdx, "sustainabilityPlan", e.target.value as "NONE" | "ESSENTIAL" | "DEVELOPMENT" | "ADVANCED" | "CUSTOM")}
                        style={{ width: "100%", height: "4.5rem", padding: "0 1rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem", outline: "none" }}
                      >
                        <option value="NONE">Sem Sustentação (R$ 0,00/mês)</option>
                        <option value="ESSENTIAL">Essential (R$ 100,00/mês, 5 e-mails / SLA 24h)</option>
                        <option value="DEVELOPMENT">Development (R$ 300,00/mês, 15 e-mails / SLA 72h)</option>
                        <option value="ADVANCED">Advanced (R$ 700,00/mês, 30+ e-mails / SLA 7d)</option>
                        <option value="CUSTOM">Customizado (Definir valor manual)</option>
                      </select>
                    </div>

                    {proj.sustainabilityPlan === "CUSTOM" && (
                      <div>
                        <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                          Valor Mensal Customizado (R$) *
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={proj.customPlanAmount === undefined || proj.customPlanAmount === 0 ? "" : proj.customPlanAmount}
                          onChange={(e) => updateProject(pIdx, "customPlanAmount", e.target.value === "" ? 0 : parseFloat(e.target.value) || 0)}
                          placeholder="Ex: 450,00"
                          style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--accent)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", fontWeight: 700, outline: "none" }}
                        />
                      </div>
                    )}

                    <div>
                      <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                        Início da Vigência da Sustentação
                      </label>
                      <input
                        type="date"
                        value={proj.sustainabilityStartDate}
                        onChange={(e) => updateProject(pIdx, "sustainabilityStartDate", e.target.value)}
                        style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem", outline: "none" }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "2rem", borderTop: "1px solid var(--st-medium)", paddingTop: "3rem" }}>
            <Link href="/admin/clients" style={{ padding: "1.2rem 2.4rem", textDecoration: "none", color: "var(--t-medium)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem" }}>
              Cancelar
            </Link>
            <button
              type="submit"
              disabled={isPending}
              className="btn btn-default-icon btn-default-accent"
              style={{ height: "5.2rem", padding: "0.4rem 0.4rem 0.4rem 2rem", fontSize: "1.5rem", cursor: isPending ? "not-allowed" : "pointer" }}
            >
              <span className="btn-caption">{isPending ? "Processando..." : "Finalizar Cadastro do Cliente"}</span>
              <i className="btn-icon" style={{ width: "4rem", height: "4rem" }}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" width="16" height="16" fill="currentColor">
                  <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                </svg>
              </i>
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}