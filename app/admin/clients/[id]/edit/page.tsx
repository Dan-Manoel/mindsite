"use client";

import { useState, useEffect, useCallback, useTransition, useMemo, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  getClientByIdAction,
  updateClientAction,
  settleInstallmentManuallyAction,
  settleInvoiceManuallyAction,
  resendInvoiceEmailAction,
  cancelInvoiceAction,
  addProjectToClientAction,
  addInstallmentToContractAction,
  resetClientPasswordAction,
  resendClientAccessInviteAction,
  updateProjectAction,
  updateContractStatusAction,
  updateInstallmentDueDateAction,
  updateInvoiceDueDateAction,
  updateSustainabilityStartDateAction,
  shiftProjectBillingStartAction,
  addPendingChargeAction,
  deletePendingChargeAction,
  closeMonthlyInvoiceAction,
} from "@/app/actions/adminClients";
import { ContractStatus, PaymentMethod } from "@prisma/client";
import IssueInvoiceModal from "@/components/admin/IssueInvoiceModal";
import { signOut } from "@/app/actions/auth";
import { isValidDocument, maskDocument } from "@/lib/validators";

export default function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [primaryEmail, setPrimaryEmail] = useState("");
interface ContractInstallmentItem {
  id: string;
  installmentNumber: number;
  description?: string | null;
  scheduledDate: string | Date;
  billingMonth?: string | null;
  amount: number | string;
  status: string;
  invoiceNumber?: string | null;
  invoiceStatus?: string | null;
}

interface ClientInvoiceItem {
  id: string;
  invoiceNumber: string;
  billingMonth?: string | null;
  isStandalone?: boolean;
  dueDate: string;
  totalAmount: number;
  status: string;
  paidAt?: string | null;
  receiptUrl?: string | null;
  checkoutUrl?: string | null;
  gatewayInvoiceUrl?: string | null;
  bankSlipUrl?: string | null;
  items?: Array<{ id: string; description: string; amount: number }>;
}

interface PendingChargeItem {
  id: string;
  description: string;
  amount: number;
  billingMonth: string | null;
  status: string;
  projectId: string | null;
  projectName: string | null;
  invoiceNumber: string | null;
  createdAt: string;
}

interface NextCyclePreviewData {
  billingMonth: string;
  dueDate: string;
  billingDay: number;
  totalAmount: number;
  items: Array<{
    type: "SUSTAINABILITY" | "INSTALLMENT" | "PENDING_CHARGE";
    description: string;
    amount: number;
    projectName?: string | null;
  }>;
}

interface ContractItem {
  id: string;
  contractType: string;
  status?: string;
  notes?: string | null;
  totalAmount?: number | string | null;
  paidAmount?: number | string | null;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  installments?: ContractInstallmentItem[];
}

interface ProjectItem {
  id: string;
  name: string;
  domain?: string | null;
  description?: string | null;
  contracts?: ContractItem[];
}

  const [secondaryEmail, setSecondaryEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [document, setDocument] = useState("");
  const [address, setAddress] = useState("");
  const [billingDay, setBillingDay] = useState<number>(5);
  const [autentiqueDocId, setAutentiqueDocId] = useState("");
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [clientInvoices, setClientInvoices] = useState<ClientInvoiceItem[]>([]);
  const [pendingCharges, setPendingCharges] = useState<PendingChargeItem[]>([]);
  const [nextCyclePreview, setNextCyclePreview] = useState<NextCyclePreviewData | null>(null);

  const currentBrasiliaMonth = () =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
    })
      .format(new Date())
      .slice(0, 7);

  // Lançamentos avulsos (PendingCharge) e Fechamento Mensal
  const [chargeDescription, setChargeDescription] = useState("");
  const [chargeAmount, setChargeAmount] = useState("");
  const [chargeMonthMode, setChargeMonthMode] = useState<"AUTO" | "SPECIFIC">("AUTO");
  const [chargeSpecificMonth, setChargeSpecificMonth] = useState(currentBrasiliaMonth);
  const [chargeProjectId, setChargeProjectId] = useState("");
  const [closingMonth, setClosingMonth] = useState(currentBrasiliaMonth);
  const [isClosingInvoice, setIsClosingInvoice] = useState(false);

  // Modal: Adiar Início de Projeto
  const [shiftingProject, setShiftingProject] = useState<{ id: string; name: string } | null>(null);
  const [shiftTargetMonth, setShiftTargetMonth] = useState(currentBrasiliaMonth);

  // Gerador de Parcelas por Mês Inicial no modal Novo Projeto
  const [newProjGenStartMonth, setNewProjGenStartMonth] = useState(currentBrasiliaMonth);
  const [newProjGenCount, setNewProjGenCount] = useState<number>(3);

  // Modais
  const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
  const [newProjName, setNewProjName] = useState("");
  const [newProjDomain, setNewProjDomain] = useState("");
  const [newProjDesc, setNewProjDesc] = useState("");
  const [newProjSetup, setNewProjSetup] = useState<number>(0);
  const [newProjInstallments, setNewProjInstallments] = useState<Array<{ amount: number; scheduledDate: string; billingMonth?: string; description: string }>>([]);
  const [newProjSustPlan, setNewProjSustPlan] = useState<"NONE" | "ESSENTIAL" | "DEVELOPMENT" | "ADVANCED" | "CUSTOM">("NONE");
  const [newProjCustomAmount, setNewProjCustomAmount] = useState<number | string>("");
  const [newProjSustStartDate, setNewProjSustStartDate] = useState(new Date().toISOString().split("T")[0]);

  const [newInstallmentContractId, setNewInstallmentContractId] = useState<string | null>(null);
  const [instAmount, setInstAmount] = useState("");
  const [instDate, setInstDate] = useState(new Date().toISOString().split("T")[0]);
  const [instDesc, setInstDesc] = useState("");

  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);

  // Modal: Dar Baixa em Parcela de Contrato (Data Retroativa + Método)
  const [settlingInstallment, setSettlingInstallment] = useState<{
    id: string;
    installmentNumber: number;
    description: string;
    amount: number;
    scheduledDate: string;
  } | null>(null);
  const [installmentPaymentDate, setInstallmentPaymentDate] = useState("");
  const [installmentPaymentMethod, setInstallmentPaymentMethod] = useState<PaymentMethod>("PIX");

  // Modal: Dar Baixa em Fatura Emitida (Data Efetiva + Método) e Reenvio de E-mail
  const [settlingInvoice, setSettlingInvoice] = useState<{
    id: string;
    invoiceNumber: string;
    totalAmount: number;
    dueDate: string;
  } | null>(null);
  const [invoicePaymentDate, setInvoicePaymentDate] = useState("");
  const [invoicePaymentMethod, setInvoicePaymentMethod] = useState<PaymentMethod>("PIX");
  const [resendingInvoiceId, setResendingInvoiceId] = useState<string | null>(null);
  const [cancellingInvoiceId, setCancellingInvoiceId] = useState<string | null>(null);

  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [isResendingInvite, setIsResendingInvite] = useState(false);

  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Modal: Editar Projeto
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [editProjName, setEditProjName] = useState("");
  const [editProjDomain, setEditProjDomain] = useState("");
  const [editProjDesc, setEditProjDesc] = useState("");

  // Modal: Confirmar Encerramento de Contrato de Sustentação
  const [endingContract, setEndingContract] = useState<{ id: string; projectName: string } | null>(null);

  // Estados de Edição Inline de Datas (Parcelas, Faturas e Sustentação)
  const [editingInstallmentId, setEditingInstallmentId] = useState<string | null>(null);
  const [editingInstallmentDate, setEditingInstallmentDate] = useState<string>("");

  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);
  const [editingInvoiceDate, setEditingInvoiceDate] = useState<string>("");

  const [editingSustContractId, setEditingSustContractId] = useState<string | null>(null);
  const [editingSustStartDate, setEditingSustStartDate] = useState<string>("");

  const toBrasiliaInputDate = (dateInput?: string | Date | null): string => {
    if (!dateInput) return new Date().toISOString().split("T")[0];
    const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
    if (isNaN(d.getTime())) return new Date().toISOString().split("T")[0];
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  };

  const showNotification = (text: string, type: "success" | "error" = "success") => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg(null), 4000);
  };

  const handleSaveInstallmentDueDate = (installmentId: string) => {
    if (!editingInstallmentDate) {
      showNotification("Selecione uma data de vencimento válida.", "error");
      return;
    }

    startTransition(async () => {
      const res = await updateInstallmentDueDateAction(installmentId, editingInstallmentDate);
      if (res.success) {
        showNotification(res.message || "Vencimento da parcela atualizado com sucesso!");
        setEditingInstallmentId(null);
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao atualizar vencimento da parcela.", "error");
      }
    });
  };

  const handleSaveInvoiceDueDate = (invoiceId: string) => {
    if (!editingInvoiceDate) {
      showNotification("Selecione uma data de vencimento válida.", "error");
      return;
    }

    startTransition(async () => {
      const res = await updateInvoiceDueDateAction(invoiceId, editingInvoiceDate);
      if (res.success) {
        showNotification(res.message || "Vencimento da fatura atualizado com sucesso!");
        setEditingInvoiceId(null);
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao atualizar vencimento da fatura.", "error");
      }
    });
  };

  const handleSaveSustStartDate = (contractId: string) => {
    if (!editingSustStartDate) {
      showNotification("Selecione uma data de início válida.", "error");
      return;
    }

    startTransition(async () => {
      const res = await updateSustainabilityStartDateAction(contractId, editingSustStartDate);
      if (res.success) {
        showNotification(res.message || "Data de início da sustentação atualizada com sucesso!");
        setEditingSustContractId(null);
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao atualizar data de início da sustentação.", "error");
      }
    });
  };

  const handleOpenEditProject = (proj: ProjectItem) => {
    setEditingProject(proj);
    setEditProjName(proj.name);
    setEditProjDomain(proj.domain || "");
    setEditProjDesc(proj.description || "");
  };

  const handleSaveEditProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;
    if (!editProjName.trim()) {
      showNotification("O nome do projeto é obrigatório.", "error");
      return;
    }

    startTransition(async () => {
      const res = await updateProjectAction(editingProject.id, {
        name: editProjName.trim(),
        domain: editProjDomain.trim() || null,
        description: editProjDesc.trim() || null,
      });
      if (res.success) {
        showNotification(res.message || "Projeto atualizado com sucesso!");
        setEditingProject(null);
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao atualizar projeto.", "error");
      }
    });
  };

  const handleUpdateContractStatus = (contractId: string, status: ContractStatus) => {
    startTransition(async () => {
      const res = await updateContractStatusAction(contractId, status);
      if (res.success) {
        showNotification(res.message || "Status do contrato atualizado!");
        setEndingContract(null);
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao atualizar status do contrato.", "error");
      }
    });
  };

  const reloadClient = useCallback(async () => {
    const client = await getClientByIdAction(resolvedParams.id);
    if (client) {
      setFullName(client.fullName || "");
      setCompanyName(client.companyName || "");
      setPrimaryEmail(client.email);
      setSecondaryEmail(client.secondaryEmail || "");
      setPhone(client.phone || "");
      setDocument(client.document || "");
      setAddress(client.address || "");
      setBillingDay(client.billingDay || 5);
      setAutentiqueDocId(client.autentiqueDocId || "");
      setProjects((client.projects as unknown as ProjectItem[]) || []);
      setClientInvoices((client.invoices as unknown as ClientInvoiceItem[]) || []);
      setPendingCharges((client.pendingCharges as unknown as PendingChargeItem[]) || []);
      setNextCyclePreview((client.nextCyclePreview as unknown as NextCyclePreviewData) || null);
      if (client.nextCyclePreview?.billingMonth) {
        setClosingMonth(client.nextCyclePreview.billingMonth);
      }
    }
  }, [resolvedParams.id]);

  useEffect(() => {
    startTransition(async () => {
      await reloadClient();
    });
  }, [reloadClient]);

  const handleOpenSettleInstallmentModal = (inst: ContractInstallmentItem) => {
    const scheduledIso = toBrasiliaInputDate(inst.scheduledDate);
    setSettlingInstallment({
      id: inst.id,
      installmentNumber: inst.installmentNumber,
      description: inst.description || `Parcela 0${inst.installmentNumber}`,
      amount: Number(inst.amount) || 0,
      scheduledDate: scheduledIso,
    });
    setInstallmentPaymentDate(scheduledIso);
    setInstallmentPaymentMethod("PIX");
  };

  const handleConfirmSettleInstallment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingInstallment) return;

    startTransition(async () => {
      const res = await settleInstallmentManuallyAction(settlingInstallment.id, {
        paymentDate: installmentPaymentDate,
        paymentMethod: installmentPaymentMethod,
      });
      if (res.success) {
        showNotification(res.message || "Parcela baixada com sucesso!");
        setSettlingInstallment(null);
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao baixar parcela.", "error");
      }
    });
  };

  const handleOpenSettleInvoiceModal = (inv: ClientInvoiceItem) => {
    const todayIso = toBrasiliaInputDate(new Date());
    setSettlingInvoice({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      totalAmount: Number(inv.totalAmount) || 0,
      dueDate: inv.dueDate,
    });
    setInvoicePaymentDate(todayIso);
    setInvoicePaymentMethod("PIX");
  };

  const handleConfirmSettleInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingInvoice) return;

    startTransition(async () => {
      const res = await settleInvoiceManuallyAction({
        invoiceId: settlingInvoice.id,
        paymentDate: invoicePaymentDate,
        paymentMethod: invoicePaymentMethod,
      });
      if (res.success) {
        showNotification(res.message || "Fatura liquidada manualmente com sucesso!");
        setSettlingInvoice(null);
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao dar baixa na fatura.", "error");
      }
    });
  };

  const handleResendInvoiceEmail = async (invoiceId: string) => {
    setResendingInvoiceId(invoiceId);
    try {
      const res = await resendInvoiceEmailAction(invoiceId);
      if (res.success) {
        showNotification(res.message || "E-mail da fatura reenviado com sucesso!");
        await reloadClient();
      } else {
        showNotification(res.error || "Falha ao reenviar e-mail da fatura.", "error");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao reenviar e-mail da fatura.";
      showNotification(msg, "error");
    } finally {
      setResendingInvoiceId(null);
    }
  };

  const handleCancelInvoice = async (invoiceId: string, invoiceNumber: string) => {
    if (!window.confirm(`Deseja realmente cancelar a fatura #${invoiceNumber}? Ela também será removida no Asaas.`)) {
      return;
    }
    setCancellingInvoiceId(invoiceId);
    try {
      const res = await cancelInvoiceAction(invoiceId);
      if (res.success) {
        showNotification(res.message || "Fatura cancelada com sucesso!");
        await reloadClient();
      } else {
        showNotification(res.error || "Falha ao cancelar fatura.", "error");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Erro ao cancelar fatura.";
      showNotification(msg, "error");
    } finally {
      setCancellingInvoiceId(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (document && !isValidDocument(document)) {
      showNotification("Documento CPF/CNPJ inválido.", "error");
      return;
    }

    startTransition(async () => {
      const res = await updateClientAction(resolvedParams.id, {
        fullName,
        companyName,
        secondaryEmail,
        phone,
        document,
        address,
        billingDay: Math.min(Math.max(Math.floor(billingDay) || 5, 1), 28),
        autentiqueDocId,
      });

      if (res.success) {
        showNotification("Cliente atualizado com sucesso!");
        router.push("/admin/clients");
      } else {
        showNotification(res.error || "Erro ao atualizar.", "error");
      }
    });
  };

  const formatMonthBr = (monthStr?: string | null): string => {
    if (!monthStr) return "";
    const [y, m] = monthStr.split("-");
    return y && m ? `${m}/${y}` : monthStr;
  };

  const addMonthsToStr = (monthStr: string, offset: number): string => {
    const [y, m] = monthStr.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + offset, 15, 12, 0, 0));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  };

  const buildDateForClientMonth = (monthStr: string): string => {
    const safeDay = Math.min(Math.max(Math.floor(billingDay) || 5, 1), 28);
    return `${monthStr}-${String(safeDay).padStart(2, "0")}`;
  };

  const handleGenerateNewProjInstallments = () => {
    const count = Math.min(Math.max(Math.floor(newProjGenCount) || 1, 1), 36);
    const startMonth = /^\d{4}-\d{2}$/.test(newProjGenStartMonth)
      ? newProjGenStartMonth
      : currentBrasiliaMonth();
    const totalSetup = Number(newProjSetup) || 0;
    const baseCents = Math.floor(Math.round(totalSetup * 100) / count);
    const remainderCents = Math.round(totalSetup * 100) - baseCents * count;

    const generated = Array.from({ length: count }, (_, idx) => {
      const mStr = addMonthsToStr(startMonth, idx);
      const amountCents = baseCents + (idx === 0 ? remainderCents : 0);
      return {
        amount: Number((amountCents / 100).toFixed(2)),
        billingMonth: mStr,
        scheduledDate: buildDateForClientMonth(mStr),
        description: `Parcela ${idx + 1}/${count}`,
      };
    });
    setNewProjInstallments(generated);
  };

  const handleAddPendingCharge = () => {
    const amt = parseFloat(chargeAmount);
    if (!chargeDescription.trim() || !Number.isFinite(amt) || amt <= 0) {
      showNotification("Informe descrição e valor maior que zero para o lançamento.", "error");
      return;
    }
    const targetMonth =
      chargeMonthMode === "SPECIFIC" && /^\d{4}-\d{2}$/.test(chargeSpecificMonth)
        ? chargeSpecificMonth
        : null;

    startTransition(async () => {
      const res = await addPendingChargeAction({
        userId: resolvedParams.id,
        description: chargeDescription.trim(),
        amount: amt,
        billingMonth: targetMonth,
        projectId: chargeProjectId || null,
      });
      if (res.success) {
        showNotification(res.message || "Lançamento adicionado com sucesso!");
        setChargeDescription("");
        setChargeAmount("");
        setChargeProjectId("");
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao adicionar lançamento.", "error");
      }
    });
  };

  const handleDeletePendingCharge = (chargeId: string) => {
    if (!window.confirm("Remover este lançamento pendente da próxima fatura?")) return;
    startTransition(async () => {
      const res = await deletePendingChargeAction(chargeId);
      if (res.success) {
        showNotification(res.message || "Lançamento removido.");
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao remover lançamento.", "error");
      }
    });
  };

  const handleCloseMonthlyInvoiceNow = async () => {
    if (!/^\d{4}-\d{2}$/.test(closingMonth)) {
      showNotification("Selecione uma competência válida (AAAA-MM).", "error");
      return;
    }
    if (
      !window.confirm(
        `Fechar e emitir agora a fatura consolidada de ${formatMonthBr(
          closingMonth
        )} (vencimento dia ${billingDay}) no Asaas e enviar por e-mail ao cliente?`
      )
    ) {
      return;
    }

    setIsClosingInvoice(true);
    try {
      const res = await closeMonthlyInvoiceAction({
        userId: resolvedParams.id,
        billingMonth: closingMonth,
        sendEmail: true,
      });
      if (res.success) {
        showNotification(res.message || "Fatura mensal consolidada emitida!");
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao fechar fatura do mês.", "error");
      }
    } catch (err: unknown) {
      showNotification(
        err instanceof Error ? err.message : "Erro ao fechar fatura do mês.",
        "error"
      );
    } finally {
      setIsClosingInvoice(false);
    }
  };

  const handleOpenShiftProjectModal = (proj: ProjectItem) => {
    const candidateMonths: string[] = [];
    for (const c of proj.contracts || []) {
      if (c.contractType === "SUSTAINABILITY" && c.startDate) {
        candidateMonths.push(toBrasiliaInputDate(c.startDate).slice(0, 7));
      }
      for (const inst of c.installments || []) {
        if (inst.status === "SCHEDULED") {
          candidateMonths.push(
            inst.billingMonth || toBrasiliaInputDate(inst.scheduledDate).slice(0, 7)
          );
        }
      }
    }
    candidateMonths.sort();
    setShiftTargetMonth(candidateMonths[0] || currentBrasiliaMonth());
    setShiftingProject({ id: proj.id, name: proj.name });
  };

  const handleConfirmShiftProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!shiftingProject) return;
    startTransition(async () => {
      const res = await shiftProjectBillingStartAction(
        shiftingProject.id,
        shiftTargetMonth
      );
      if (res.success) {
        showNotification(res.message || "Início do projeto deslocado com sucesso!");
        setShiftingProject(null);
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao adiar início do projeto.", "error");
      }
    });
  };

  const handleAddDynamicInstallment = () => {
    const currentSum = newProjInstallments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
    const remaining = Math.max(0, (Number(newProjSetup) || 0) - currentSum);
    const nextIndex = newProjInstallments.length + 1;
    const baseMonth =
      newProjInstallments.length > 0 && newProjInstallments[newProjInstallments.length - 1].scheduledDate
        ? addMonthsToStr(newProjInstallments[newProjInstallments.length - 1].scheduledDate.slice(0, 7), 1)
        : currentBrasiliaMonth();

    setNewProjInstallments([
      ...newProjInstallments,
      {
        amount: remaining,
        billingMonth: baseMonth,
        scheduledDate: buildDateForClientMonth(baseMonth),
        description: `Parcela 0${nextIndex} - Setup`,
      },
    ]);
  };

  const handleRemoveDynamicInstallment = (index: number) => {
    setNewProjInstallments(newProjInstallments.filter((_, i) => i !== index));
  };

  const handleUpdateDynamicInstallment = (index: number, field: string, val: string | number) => {
    const updated = [...newProjInstallments];
    updated[index] = { ...updated[index], [field]: val };
    setNewProjInstallments(updated);
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjName.trim()) {
      showNotification("Nome do projeto é obrigatório.", "error");
      return;
    }

    const setupVal = Number(newProjSetup) || 0;
    if (setupVal > 0 && newProjInstallments.length > 0) {
      const sum = newProjInstallments.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
      if (Math.abs(sum - setupVal) > 0.01) {
        showNotification(
          `A soma das parcelas (R$ ${sum.toFixed(2)}) não confere com o setup (R$ ${setupVal.toFixed(2)}).`,
          "error"
        );
        return;
      }
    }

    startTransition(async () => {
      const res = await addProjectToClientAction(resolvedParams.id, {
        name: newProjName,
        domain: newProjDomain,
        description: newProjDesc,
        setupAmount: setupVal,
        installments: newProjInstallments.map((inst) => ({
          amount: Number(inst.amount) || 0,
          scheduledDate: inst.scheduledDate,
          billingMonth: inst.billingMonth || inst.scheduledDate.slice(0, 7),
          description: inst.description,
        })),
        sustainabilityPlan: newProjSustPlan,
        customPlanAmount: newProjSustPlan === "CUSTOM" ? Number(newProjCustomAmount) || 0 : undefined,
        sustainabilityStartDate: newProjSustStartDate,
      });

      if (res.success) {
        showNotification("Projeto criado com sucesso!");
        setIsNewProjectModalOpen(false);
        setNewProjName("");
        setNewProjDomain("");
        setNewProjDesc("");
        setNewProjSetup(0);
        setNewProjInstallments([]);
        setNewProjSustPlan("NONE");
        setNewProjCustomAmount("");
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao criar projeto.", "error");
      }
    });
  };

  const handleAddInstallment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInstallmentContractId || !instAmount || !instDate) {
      showNotification("Preencha todos os campos da parcela.", "error");
      return;
    }

    startTransition(async () => {
      const res = await addInstallmentToContractAction(newInstallmentContractId, {
        amount: parseFloat(instAmount) || 0,
        scheduledDate: instDate,
        description: instDesc,
      });

      if (res.success) {
        showNotification("Parcela adicionada com sucesso!");
        setNewInstallmentContractId(null);
        setInstAmount("");
        setInstDesc("");
        await reloadClient();
      } else {
        showNotification(res.error || "Erro ao adicionar parcela.", "error");
      }
    });
  };

  const clientSustainabilityDetails = useMemo(() => {
    for (const proj of projects) {
      for (const contract of proj.contracts || []) {
        if (contract.contractType === "SUSTAINABILITY" && contract.status === "ACTIVE") {
          const val = Number(contract.totalAmount) || 0;
          let planName = "Custom";
          if (contract.notes?.includes("ESSENTIAL") || val === 100) planName = "Essential";
          else if (contract.notes?.includes("DEVELOPMENT") || val === 300) planName = "Development";
          else if (contract.notes?.includes("ADVANCED") || val === 700) planName = "Advanced";
          return {
            contractId: contract.id,
            planName,
            monthlyAmount: val,
          };
        }
      }
    }
    return null;
  }, [projects]);

  const clientPendingInstallments = useMemo(() => {
    const list: Array<{
      id: string;
      installmentNumber: number;
      description: string;
      amount: number;
      scheduledDate: string;
      projectName: string;
      invoiceNumber?: string | null;
      invoiceStatus?: string | null;
    }> = [];
    for (const proj of projects) {
      for (const contract of proj.contracts || []) {
        for (const inst of contract.installments || []) {
          if (inst.status !== "PAID" && inst.status !== "CANCELLED") {
            list.push({
              id: inst.id,
              installmentNumber: inst.installmentNumber,
              description: inst.description || `Parcela 0${inst.installmentNumber}`,
              amount: Number(inst.amount) || 0,
              scheduledDate:
                typeof inst.scheduledDate === "string"
                  ? inst.scheduledDate
                  : new Date(inst.scheduledDate).toISOString(),
              projectName: proj.name,
              invoiceNumber: inst.invoiceNumber || null,
              invoiceStatus: inst.invoiceStatus || null,
            });
          }
        }
      }
    }
    return list;
  }, [projects]);

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 6) {
      showNotification("A senha deve ter no mínimo 6 caracteres.", "error");
      return;
    }

    startTransition(async () => {
      const res = await resetClientPasswordAction(resolvedParams.id, newPassword);
      if (res.success) {
        showNotification("Senha de acesso redefinida com sucesso!");
        setIsPasswordModalOpen(false);
        setNewPassword("");
      } else {
        showNotification(res.error || "Erro ao redefinir senha.", "error");
      }
    });
  };

  const handleResendAccessInvite = async () => {
    setIsResendingInvite(true);
    try {
      const res = await resendClientAccessInviteAction(resolvedParams.id);
      if (res.success) {
        showNotification(
          res.message || "Novo link de ativação enviado por e-mail!"
        );
      } else {
        showNotification(
          res.error || "Erro ao reenviar link de ativação.",
          "error"
        );
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Erro ao reenviar link de acesso.";
      showNotification(msg, "error");
    } finally {
      setIsResendingInvite(false);
    }
  };

  return (
    <main className="mxd-page-content inner-page-content" style={{ minHeight: "100vh", backgroundColor: "var(--base)", paddingBottom: "10rem" }}>
      <div className="mxd-container grid-l-container" style={{ maxWidth: "1000px" }}>

        {/* Notificação Toast */}
        {feedbackMsg && (
          <div
            style={{
              position: "fixed",
              top: "3rem",
              right: "3rem",
              zIndex: 9999,
              padding: "1.4rem 2rem",
              backgroundColor: feedbackMsg.type === "success" ? "#064e3b" : "#7f1d1d",
              border: `1px solid ${feedbackMsg.type === "success" ? "#10b981" : "#ef4444"}`,
              color: "#ffffff",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.3rem",
              borderRadius: "0.2rem",
              boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
            }}
          >
            {feedbackMsg.text}
          </div>
        )}

        {/* Cabeçalho Refatorado em Duas Linhas */}
        <div className="mxd-block" style={{ paddingTop: "4rem", paddingBottom: "2.5rem", borderBottom: "1px solid var(--st-medium)", marginBottom: "4rem" }}>
          {/* Linha Superior: Breadcrumb à esquerda e Botão Sair [→ alinhado ao extremo direito */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1.5rem", marginBottom: "1.6rem" }}>
            <Link
              href="/admin/dashboard"
              className="tag tag-s tag-medium"
              style={{
                color: "var(--accent)",
                display: "inline-flex",
                alignItems: "center",
                gap: "0.5rem",
                textDecoration: "none",
                fontWeight: 700,
                fontFamily: "var(--_font-accent)",
                textTransform: "uppercase",
              }}
            >
              ← DASHBOARD // CLIENTES
            </Link>

            <form action={signOut} style={{ width: "auto", margin: 0, display: "inline-flex", flexShrink: 0 }}>
              <button
                type="submit"
                className="btn btn-line-icon btn-line-icon-small btn-line-medium slide-left"
                style={{ height: "3.8rem", padding: "0 1.6rem", fontSize: "1.2rem" }}
              >
                <span className="btn-caption">Sair [→</span>
              </button>
            </form>
          </div>

          {/* Linha Principal: Título Editar com quebra fluida à esquerda e botões de ação à direita */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "2rem" }}>
            <h1 style={{ fontSize: "clamp(2.4rem, 3vw, 3.8rem)", fontWeight: 700, margin: 0, color: "var(--t-bright)", fontFamily: "var(--_font-default)", flex: "1 1 300px", wordBreak: "break-word" }}>
              Editar: {fullName || primaryEmail}
            </h1>

            <div style={{ display: "flex", alignItems: "center", gap: "1.2rem", flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setIsInvoiceModalOpen(true)}
                className="btn btn-default-icon btn-default-accent slide-right"
                style={{ height: "4.2rem", padding: "0.4rem 0.4rem 0.4rem 1.4rem", fontSize: "1.3rem" }}
              >
                <span className="btn-caption" style={{ fontFamily: "var(--_font-accent)", fontWeight: 700 }}>⚡ Emitir Fatura</span>
                <i className="btn-icon" style={{ width: "3.2rem", height: "3.2rem" }}>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" width="12" height="12" fill="currentColor">
                    <path d="M8,1h2v16H8V1z M1,8h16v2H1V8z" />
                  </svg>
                </i>
              </button>

              <button
                type="button"
                onClick={() => setIsNewProjectModalOpen(true)}
                className="btn btn-default-icon btn-default-outline slide-right"
                style={{ height: "4.2rem", padding: "0.4rem 0.4rem 0.4rem 1.4rem", fontSize: "1.3rem" }}
              >
                <span className="btn-caption" style={{ fontFamily: "var(--_font-accent)" }}>+ Novo Projeto</span>
                <i className="btn-icon" style={{ width: "3.2rem", height: "3.2rem" }}>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" width="12" height="12" fill="currentColor">
                    <path d="M8,1h2v16H8V1z M1,8h16v2H1V8z" />
                  </svg>
                </i>
              </button>

              <Link className="btn btn-line-icon btn-line-icon-small btn-line-medium slide-left" href="/admin/clients">
                <span className="btn-caption" style={{ fontSize: "1.3rem" }}>Voltar à Lista</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Formulário de Edição */}
        <form onSubmit={handleSubmit} className="form" style={{ display: "flex", flexDirection: "column", gap: "3rem" }}>
          
          {/* Dados Pessoais / Corporativos */}
          <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", padding: "3.5rem", borderRadius: "0.4rem" }}>
            <h4 style={{ fontSize: "1.6rem", color: "var(--t-bright)", margin: "0 0 2rem 0", fontFamily: "var(--_font-accent)" }}>
              Dados Cadastrais
            </h4>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem" }}>
              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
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
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-muted)", marginBottom: "0.6rem" }}>
                  E-mail Principal (Login Supabase)
                </label>
                <input
                  type="email"
                  disabled
                  value={primaryEmail}
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-muted)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", opacity: 0.7 }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  E-mail Secundário (Financeiro / Cópia)
                </label>
                <input
                  type="email"
                  value={secondaryEmail}
                  onChange={(e) => setSecondaryEmail(e.target.value)}
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  CPF / CNPJ
                </label>
                <input
                  type="text"
                  value={document}
                  onChange={(e) => setDocument(maskDocument(e.target.value))}
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  Telefone / WhatsApp
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                  Endereço Comercial / Faturamento
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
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
                  Ao alterar este dia e salvar, todas as parcelas AGENDADAS serão sincronizadas automaticamente.
                </span>
              </div>

              <div style={{ gridColumn: "1 / -1" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.6rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <label style={{ fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)" }}>
                    ID do Documento Autentique (Contrato Digital)
                  </label>
                  <span style={{ fontSize: "1.1rem", color: "var(--accent)", fontFamily: "var(--_font-accent)" }}>
                    * Ao salvar com novo ID, o cliente recebe e-mail automático com link de assinatura
                  </span>
                </div>
                <input
                  type="text"
                  placeholder="Ex: c7a9e34b-1234-5678-9abc-def012345678"
                  value={autentiqueDocId}
                  onChange={(e) => setAutentiqueDocId(e.target.value)}
                  style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                />
              </div>
            </div>
          </div>

          {/* Projetos & Contratos */}
          <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", padding: "3.5rem", borderRadius: "0.4rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
              <div>
                <h4 style={{ fontSize: "1.8rem", color: "var(--t-bright)", margin: 0, fontFamily: "var(--_font-accent)" }}>
                  Projetos, Contratos & Parcelas
                </h4>
                <p style={{ color: "var(--t-medium)", fontSize: "1.3rem", margin: "0.4rem 0 0 0" }}>
                  Gerencie contratos, adicione parcelas de setup/extras e conceda baixa manual.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsNewProjectModalOpen(true)}
                className="btn btn-line-icon btn-line-icon-small btn-line-default slide-right"
              >
                <span className="btn-caption" style={{ fontSize: "1.2rem", fontFamily: "var(--_font-accent)" }}>+ Novo Projeto</span>
              </button>
            </div>

            {projects.length === 0 ? (
              <div style={{ padding: "3rem", textAlign: "center", border: "1px dashed var(--st-medium)", borderRadius: "0.4rem" }}>
                <p style={{ color: "var(--t-muted)", fontSize: "1.3rem", margin: "0 0 1.5rem 0" }}>Nenhum projeto vinculado a este cliente.</p>
                <button
                  type="button"
                  onClick={() => setIsNewProjectModalOpen(true)}
                  className="btn btn-default-icon btn-default-accent"
                  style={{ height: "4rem", padding: "0 2rem", fontSize: "1.3rem" }}
                >
                  Cadastrar Primeiro Projeto
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "2.5rem" }}>
                {projects.map((p) => (
                  <div key={p.id} style={{ padding: "2.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", borderRadius: "0.4rem" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1.5rem", marginBottom: "1.5rem" }}>
                      <div>
                        <strong style={{ fontSize: "1.7rem", color: "var(--t-bright)", display: "block", fontFamily: "var(--_font-default)" }}>
                          {p.name}
                        </strong>
                        <span style={{ fontSize: "1.2rem", color: "var(--accent)", fontFamily: "var(--_font-accent)" }}>
                          {p.domain ? `🌐 ${p.domain}` : "Sem domínio vinculado"}
                        </span>
                        {p.description && (
                          <p style={{ fontSize: "1.3rem", color: "var(--t-medium)", margin: "0.6rem 0 0 0" }}>
                            {p.description}
                          </p>
                        )}
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() => handleOpenShiftProjectModal(p)}
                          style={{
                            padding: "0.5rem 1.2rem",
                            fontSize: "1.1rem",
                            fontFamily: "var(--_font-accent)",
                            fontWeight: 700,
                            backgroundColor: "rgba(245, 158, 11, 0.1)",
                            border: "1px solid rgba(245, 158, 11, 0.4)",
                            color: "#f59e0b",
                            borderRadius: "0.2rem",
                            cursor: "pointer",
                          }}
                        >
                          📅 Adiar Início
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditProject(p)}
                          style={{
                            padding: "0.5rem 1.2rem",
                            fontSize: "1.1rem",
                            fontFamily: "var(--_font-accent)",
                            fontWeight: 700,
                            backgroundColor: "var(--base-tint)",
                            border: "1px solid var(--st-medium)",
                            color: "var(--t-bright)",
                            borderRadius: "0.2rem",
                            cursor: "pointer",
                          }}
                        >
                          ✎ Editar Projeto
                        </button>
                        <span className="tag tag-s tag-medium" style={{ color: "var(--accent)", fontFamily: "var(--_font-accent)" }}>
                          {p.contracts?.length || 0} Contrato(s)
                        </span>
                      </div>
                    </div>

                    {/* Exibição em Tempo Real do Setup */}
                    {(() => {
                      const devContract = p.contracts?.find((c) => c.contractType === "PROJECT_DEV");
                      const setupTotal = devContract ? Number(devContract.totalAmount || 0) : 0;
                      const setupPaid = devContract ? Number(devContract.paidAmount || 0) : 0;
                      const setupRemaining = Math.max(0, setupTotal - setupPaid);

                      return (
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "1.5rem",
                            flexWrap: "wrap",
                            padding: "1.2rem 1.6rem",
                            backgroundColor: "var(--base-tint)",
                            border: "1px solid var(--st-medium)",
                            borderRadius: "0.4rem",
                            marginBottom: "1.5rem",
                            fontFamily: "var(--_font-accent)",
                            fontSize: "1.2rem",
                          }}
                        >
                          <div>
                            <span style={{ color: "var(--t-muted)", textTransform: "uppercase", fontSize: "1rem", display: "block" }}>Custo de Setup</span>
                            <strong style={{ color: "var(--t-bright)", fontSize: "1.4rem" }}>R$ {setupTotal.toFixed(2).replace(".", ",")}</strong>
                          </div>
                          <span style={{ color: "var(--st-medium)" }}>|</span>
                          <div>
                            <span style={{ color: "var(--t-muted)", textTransform: "uppercase", fontSize: "1rem", display: "block" }}>Total Liquidado</span>
                            <strong style={{ color: "#10b981", fontSize: "1.4rem" }}>R$ {setupPaid.toFixed(2).replace(".", ",")}</strong>
                          </div>
                          <span style={{ color: "var(--st-medium)" }}>|</span>
                          <div>
                            <span style={{ color: "var(--t-muted)", textTransform: "uppercase", fontSize: "1rem", display: "block" }}>Saldo Restante do Setup</span>
                            <strong style={{ color: "var(--accent)", fontSize: "1.5rem", fontWeight: 700 }}>R$ {setupRemaining.toFixed(2).replace(".", ",")}</strong>
                          </div>
                        </div>
                      );
                    })()}

                    {p.contracts?.map((c) => (
                      <div key={c.id} style={{ marginTop: "1.5rem", padding: "2rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", borderRadius: "0.4rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", marginBottom: "1.5rem" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "1.2rem", flexWrap: "wrap" }}>
                            <span style={{ fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-muted)", fontFamily: "var(--_font-accent)" }}>
                              Tipo: <strong style={{ color: "var(--t-bright)" }}>{c.contractType}</strong>
                            </span>
                            <span style={{ color: "var(--st-medium)" }}>|</span>
                            <span style={{ fontSize: "1.1rem", color: "var(--t-muted)", fontFamily: "var(--_font-accent)" }}>
                              Valor Total Contratado: <strong style={{ color: "var(--t-bright)" }}>R$ {Number(c.totalAmount || 0).toFixed(2).replace(".", ",")}</strong>
                            </span>
                            <span style={{ color: "var(--st-medium)" }}>|</span>
                            <span style={{ fontSize: "1.1rem", color: "var(--t-muted)", fontFamily: "var(--_font-accent)" }}>
                              Total Liquidado: <strong style={{ color: "#10b981" }}>R$ {Number(c.paidAmount || 0).toFixed(2).replace(".", ",")}</strong>
                            </span>
                            {c.contractType === "PROJECT_DEV" && (
                              <>
                                <span style={{ color: "var(--st-medium)" }}>|</span>
                                <span style={{ fontSize: "1.2rem", color: "var(--t-muted)", fontFamily: "var(--_font-accent)" }}>
                                  Saldo em Aberto: <strong style={{ color: "var(--accent)", fontWeight: 700, fontSize: "1.3rem" }}>R$ {Math.max(0, Number(c.totalAmount || 0) - Number(c.paidAmount || 0)).toFixed(2).replace(".", ",")}</strong>
                                </span>
                              </>
                            )}
                            {c.contractType === "SUSTAINABILITY" && (
                              <>
                                <span style={{ color: "var(--st-medium)" }}>|</span>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: "0.8rem", fontSize: "1.1rem", color: "var(--t-muted)", fontFamily: "var(--_font-accent)" }}>
                                  Início/Vigência:{" "}
                                  {editingSustContractId === c.id ? (
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                                      <input
                                        type="date"
                                        value={editingSustStartDate}
                                        onChange={(e) => setEditingSustStartDate(e.target.value)}
                                        style={{
                                          height: "3.2rem",
                                          padding: "0 0.8rem",
                                          backgroundColor: "var(--base)",
                                          border: "1px solid var(--accent)",
                                          color: "var(--t-bright)",
                                          fontFamily: "var(--_font-accent)",
                                          fontSize: "1.1rem",
                                          borderRadius: "0.2rem",
                                          outline: "none",
                                        }}
                                      />
                                      <button
                                        type="button"
                                        disabled={isPending}
                                        onClick={() => handleSaveSustStartDate(c.id)}
                                        title="Salvar"
                                        style={{
                                          height: "3.2rem",
                                          padding: "0 0.9rem",
                                          backgroundColor: "var(--accent)",
                                          border: "none",
                                          color: "#ffffff",
                                          fontFamily: "var(--_font-accent)",
                                          fontSize: "1.1rem",
                                          fontWeight: 700,
                                          borderRadius: "0.2rem",
                                          cursor: "pointer",
                                        }}
                                      >
                                        ✓ Salvar
                                      </button>
                                      <button
                                        type="button"
                                        disabled={isPending}
                                        onClick={() => setEditingSustContractId(null)}
                                        title="Cancelar"
                                        style={{
                                          height: "3.2rem",
                                          padding: "0 0.8rem",
                                          backgroundColor: "var(--base)",
                                          border: "1px solid var(--st-medium)",
                                          color: "var(--t-muted)",
                                          fontFamily: "var(--_font-accent)",
                                          fontSize: "1.1rem",
                                          borderRadius: "0.2rem",
                                          cursor: "pointer",
                                        }}
                                      >
                                        ✕
                                      </button>
                                    </span>
                                  ) : (
                                    <>
                                      <strong style={{ color: "var(--t-bright)" }}>
                                        {c.startDate
                                          ? new Date(c.startDate).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })
                                          : "Não definida"}
                                      </strong>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingSustContractId(c.id);
                                          setEditingSustStartDate(toBrasiliaInputDate(c.startDate));
                                        }}
                                        style={{
                                          padding: "0.3rem 0.8rem",
                                          fontSize: "1.05rem",
                                          backgroundColor: "var(--base)",
                                          color: "var(--t-bright)",
                                          border: "1px solid var(--st-medium)",
                                          borderRadius: "0.2rem",
                                          cursor: "pointer",
                                          fontFamily: "var(--_font-accent)",
                                          fontWeight: 600,
                                        }}
                                      >
                                        ✎ Alterar Início
                                      </button>
                                    </>
                                  )}
                                </span>
                              </>
                            )}
                          </div>

                          <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                            <span style={{
                              padding: "0.3rem 0.8rem",
                              fontSize: "1rem",
                              fontFamily: "var(--_font-accent)",
                              fontWeight: 700,
                              borderRadius: "0.2rem",
                              backgroundColor:
                                c.status === "ACTIVE"
                                  ? "rgba(16, 185, 129, 0.1)"
                                  : c.status === "SUSPENDED"
                                  ? "rgba(245, 158, 11, 0.1)"
                                  : "rgba(239, 68, 68, 0.1)",
                              color:
                                c.status === "ACTIVE"
                                  ? "#10b981"
                                  : c.status === "SUSPENDED"
                                  ? "#f59e0b"
                                  : "#ef4444",
                              border: `1px solid ${
                                c.status === "ACTIVE"
                                  ? "rgba(16, 185, 129, 0.3)"
                                  : c.status === "SUSPENDED"
                                  ? "rgba(245, 158, 11, 0.3)"
                                  : "rgba(239, 68, 68, 0.3)"
                              }`
                            }}>
                              {c.status === "ACTIVE"
                                ? "ATIVO"
                                : c.status === "SUSPENDED"
                                ? "PAUSADO"
                                : c.status === "COMPLETED" || c.status === "CANCELLED"
                                ? "ENCERRADO"
                                : c.status}
                            </span>

                            {c.contractType === "SUSTAINABILITY" && (
                              <>
                                {c.status === "ACTIVE" && (
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => handleUpdateContractStatus(c.id, "SUSPENDED")}
                                    style={{
                                      padding: "0.4rem 1rem",
                                      fontSize: "1.1rem",
                                      backgroundColor: "rgba(245, 158, 11, 0.12)",
                                      color: "#f59e0b",
                                      border: "1px solid rgba(245, 158, 11, 0.4)",
                                      borderRadius: "0.2rem",
                                      cursor: "pointer",
                                      fontFamily: "var(--_font-accent)",
                                      fontWeight: 600,
                                    }}
                                  >
                                    ⏸ Pausar Cobrança
                                  </button>
                                )}

                                {(c.status === "SUSPENDED" || c.status === "COMPLETED" || c.status === "CANCELLED") && (
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => handleUpdateContractStatus(c.id, "ACTIVE")}
                                    style={{
                                      padding: "0.4rem 1rem",
                                      fontSize: "1.1rem",
                                      backgroundColor: "rgba(16, 185, 129, 0.12)",
                                      color: "#10b981",
                                      border: "1px solid rgba(16, 185, 129, 0.4)",
                                      borderRadius: "0.2rem",
                                      cursor: "pointer",
                                      fontFamily: "var(--_font-accent)",
                                      fontWeight: 600,
                                    }}
                                  >
                                    ▶ Reativar
                                  </button>
                                )}

                                {(c.status === "ACTIVE" || c.status === "SUSPENDED") && (
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => setEndingContract({ id: c.id, projectName: p.name })}
                                    style={{
                                      padding: "0.4rem 1rem",
                                      fontSize: "1.1rem",
                                      backgroundColor: "rgba(239, 68, 68, 0.1)",
                                      color: "#ef4444",
                                      border: "1px solid rgba(239, 68, 68, 0.4)",
                                      borderRadius: "0.2rem",
                                      cursor: "pointer",
                                      fontFamily: "var(--_font-accent)",
                                      fontWeight: 600,
                                    }}
                                  >
                                    ✕ Encerrar Contrato
                                  </button>
                                )}
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setNewInstallmentContractId(c.id);
                                setInstAmount("");
                                setInstDesc("");
                              }}
                              style={{
                                padding: "0.4rem 1rem",
                                fontSize: "1.1rem",
                                backgroundColor: "transparent",
                                color: "var(--accent)",
                                border: "1px solid var(--accent)",
                                borderRadius: "0.2rem",
                                cursor: "pointer",
                                fontFamily: "var(--_font-accent)",
                                fontWeight: 600,
                              }}
                            >
                              + Nova Parcela
                            </button>
                          </div>
                        </div>

                        {c.installments && c.installments.length > 0 ? (
                          <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "1.2rem", fontFamily: "var(--_font-accent)" }}>
                              <thead>
                                <tr style={{ borderBottom: "1px solid var(--st-medium)", color: "var(--t-muted)", fontSize: "1rem", textTransform: "uppercase" }}>
                                  <th style={{ padding: "0.8rem", textAlign: "left" }}>Parcela</th>
                                  <th style={{ padding: "0.8rem", textAlign: "left" }}>Fatura / Identificador</th>
                                  <th style={{ padding: "0.8rem", textAlign: "left" }}>Vencimento</th>
                                  <th style={{ padding: "0.8rem", textAlign: "right" }}>Valor</th>
                                  <th style={{ padding: "0.8rem", textAlign: "center" }}>Status</th>
                                  <th style={{ padding: "0.8rem", textAlign: "right" }}>Ação Dono</th>
                                </tr>
                              </thead>
                              <tbody>
                                {c.installments?.map((inst) => {
                                  const isPaid = inst.status === "PAID";
                                  const dateStr = new Date(inst.scheduledDate).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
                                  return (
                                    <tr key={inst.id} style={{ borderBottom: "1px solid var(--st-medium)" }}>
                                      <td style={{ padding: "1rem 0.8rem", color: "var(--t-bright)" }}>
                                        #{inst.installmentNumber} - {inst.description || "Parcela"}
                                      </td>
                                      <td style={{ padding: "1rem 0.8rem" }}>
                                        {inst.invoiceNumber ? (
                                          <span style={{
                                            fontFamily: "var(--_font-mono, monospace)",
                                            fontSize: "1.05rem",
                                            fontWeight: 700,
                                            color: "var(--accent)",
                                            backgroundColor: "rgba(0, 43, 186, 0.08)",
                                            border: "1px solid rgba(0, 43, 186, 0.25)",
                                            padding: "0.2rem 0.6rem",
                                            borderRadius: "0.2rem",
                                            display: "inline-block",
                                          }}>
                                            [ #{inst.invoiceNumber} ]
                                          </span>
                                        ) : (
                                          <span style={{
                                            fontFamily: "var(--_font-mono, monospace)",
                                            fontSize: "0.95rem",
                                            color: "var(--t-muted)",
                                            backgroundColor: "rgba(255, 255, 255, 0.05)",
                                            border: "1px solid var(--st-medium)",
                                            padding: "0.2rem 0.6rem",
                                            borderRadius: "0.2rem",
                                            display: "inline-block",
                                          }}>
                                            #AGENDADO
                                          </span>
                                        )}
                                      </td>
                                      <td style={{ padding: "1rem 0.8rem", color: "var(--t-medium)" }}>
                                        {editingInstallmentId === inst.id && !isPaid ? (
                                          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                                            <input
                                              type="date"
                                              value={editingInstallmentDate}
                                              onChange={(e) => setEditingInstallmentDate(e.target.value)}
                                              style={{
                                                height: "3.2rem",
                                                padding: "0 0.8rem",
                                                backgroundColor: "var(--base)",
                                                border: "1px solid var(--accent)",
                                                color: "var(--t-bright)",
                                                fontFamily: "var(--_font-accent)",
                                                fontSize: "1.1rem",
                                                borderRadius: "0.2rem",
                                                outline: "none",
                                              }}
                                            />
                                            <button
                                              type="button"
                                              disabled={isPending}
                                              onClick={() => handleSaveInstallmentDueDate(inst.id)}
                                              title="Salvar vencimento"
                                              style={{
                                                height: "3.2rem",
                                                padding: "0 0.8rem",
                                                backgroundColor: "var(--accent)",
                                                border: "none",
                                                color: "#ffffff",
                                                fontFamily: "var(--_font-accent)",
                                                fontSize: "1.1rem",
                                                fontWeight: 700,
                                                borderRadius: "0.2rem",
                                                cursor: "pointer",
                                              }}
                                            >
                                              ✓
                                            </button>
                                            <button
                                              type="button"
                                              disabled={isPending}
                                              onClick={() => setEditingInstallmentId(null)}
                                              title="Cancelar"
                                              style={{
                                                height: "3.2rem",
                                                padding: "0 0.8rem",
                                                backgroundColor: "var(--base)",
                                                border: "1px solid var(--st-medium)",
                                                color: "var(--t-muted)",
                                                fontFamily: "var(--_font-accent)",
                                                fontSize: "1.1rem",
                                                borderRadius: "0.2rem",
                                                cursor: "pointer",
                                              }}
                                            >
                                              ✕
                                            </button>
                                          </div>
                                        ) : (
                                          <div style={{ display: "inline-flex", alignItems: "center", gap: "0.6rem" }}>
                                            <span>{dateStr}</span>
                                            {!isPaid && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setEditingInstallmentId(inst.id);
                                                  setEditingInstallmentDate(toBrasiliaInputDate(inst.scheduledDate));
                                                }}
                                                title="Editar data de vencimento da parcela"
                                                style={{
                                                  padding: "0.2rem 0.6rem",
                                                  fontSize: "1rem",
                                                  backgroundColor: "var(--base)",
                                                  color: "var(--t-bright)",
                                                  border: "1px solid var(--st-medium)",
                                                  borderRadius: "0.2rem",
                                                  cursor: "pointer",
                                                  fontFamily: "var(--_font-accent)",
                                                }}
                                              >
                                                ✎
                                              </button>
                                            )}
                                          </div>
                                        )}
                                      </td>
                                      <td style={{ padding: "1rem 0.8rem", textAlign: "right", color: "var(--t-bright)", fontWeight: 700 }}>
                                        R$ {Number(inst.amount).toFixed(2).replace(".", ",")}
                                      </td>
                                      <td style={{ padding: "1rem 0.8rem", textAlign: "center" }}>
                                        <span style={{
                                          padding: "0.2rem 0.6rem",
                                          fontSize: "0.95rem",
                                          borderRadius: "0.2rem",
                                          backgroundColor: isPaid ? "rgba(16, 185, 129, 0.1)" : inst.status === "BILLED" ? "rgba(245, 158, 11, 0.1)" : "rgba(59, 130, 246, 0.1)",
                                          color: isPaid ? "#10b981" : inst.status === "BILLED" ? "#f59e0b" : "#3b82f6",
                                          border: `1px solid ${isPaid ? "rgba(16, 185, 129, 0.3)" : inst.status === "BILLED" ? "rgba(245, 158, 11, 0.3)" : "rgba(59, 130, 246, 0.3)"}`
                                        }}>
                                          {isPaid ? "PAGO" : inst.status === "BILLED" ? "FATURADO" : "AGENDADO"}
                                        </span>
                                      </td>
                                      <td style={{ padding: "1rem 0.8rem", textAlign: "right" }}>
                                        {!isPaid ? (
                                          <button
                                            type="button"
                                            disabled={isPending}
                                            onClick={() => handleOpenSettleInstallmentModal(inst)}
                                            style={{
                                              padding: "0.4rem 1rem",
                                              fontSize: "1.1rem",
                                              backgroundColor: "var(--accent)",
                                              color: "#ffffff",
                                              border: "none",
                                              borderRadius: "0.2rem",
                                              cursor: "pointer",
                                              fontFamily: "var(--_font-accent)",
                                              fontWeight: 600,
                                            }}
                                          >
                                            Dar Baixa
                                          </button>
                                        ) : (
                                          <span style={{ color: "var(--t-muted)", fontSize: "1.1rem" }}>Liquidada</span>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <p style={{ color: "var(--t-muted)", fontSize: "1.2rem", margin: 0, fontStyle: "italic" }}>
                            Nenhuma parcela cadastrada para este contrato.
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Seção 2.5: Lançamentos Avulsos na Fatura + Fechamento Mensal Consolidado */}
          <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", padding: "3rem", borderRadius: "0.4rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1.5rem", marginBottom: "2rem" }}>
              <div>
                <h3 style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--t-bright)", margin: "0 0 0.5rem 0", fontFamily: "var(--_font-accent)" }}>
                  Lançamentos Avulsos na Fatura (Extras / Chamados / Balões)
                </h3>
                <p style={{ fontSize: "1.2rem", color: "var(--t-muted)", margin: 0 }}>
                  Adicione itens avulsos que serão consolidados automaticamente na próxima fatura mensal (vencimento dia {billingDay}).
                </p>
              </div>
            </div>

            {/* Formulário Rápido de PendingCharge */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "2fr 1fr 1.2fr 1fr auto",
                gap: "1rem",
                alignItems: "end",
                padding: "1.8rem",
                backgroundColor: "var(--base)",
                border: "1px solid var(--st-medium)",
                borderRadius: "0.3rem",
                marginBottom: "2rem",
              }}
            >
              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1rem", textTransform: "uppercase", color: "var(--t-muted)", marginBottom: "0.5rem" }}>
                  Descrição *
                </label>
                <input
                  type="text"
                  value={chargeDescription}
                  onChange={(e) => setChargeDescription(e.target.value)}
                  placeholder="Ex: Chamado Avançado - Nova Página"
                  style={{ width: "100%", height: "4rem", padding: "0 1.2rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem", outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1rem", textTransform: "uppercase", color: "var(--t-muted)", marginBottom: "0.5rem" }}>
                  Valor (R$) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={chargeAmount}
                  onChange={(e) => setChargeAmount(e.target.value)}
                  placeholder="0,00"
                  style={{ width: "100%", height: "4rem", padding: "0 1.2rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", fontWeight: 700, outline: "none" }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1rem", textTransform: "uppercase", color: "var(--t-muted)", marginBottom: "0.5rem" }}>
                  Competência
                </label>
                <div style={{ display: "flex", gap: "0.6rem" }}>
                  <select
                    value={chargeMonthMode}
                    onChange={(e) => setChargeMonthMode(e.target.value as "AUTO" | "SPECIFIC")}
                    style={{ width: "100%", height: "4rem", padding: "0 0.8rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.15rem", outline: "none" }}
                  >
                    <option value="AUTO">Próxima Fatura Aberta (Automático)</option>
                    <option value="SPECIFIC">Mês Específico (AAAA-MM)</option>
                  </select>
                  {chargeMonthMode === "SPECIFIC" && (
                    <input
                      type="month"
                      value={chargeSpecificMonth}
                      onChange={(e) => setChargeSpecificMonth(e.target.value)}
                      style={{ height: "4rem", padding: "0 0.8rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--accent)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.15rem", outline: "none" }}
                    />
                  )}
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1rem", textTransform: "uppercase", color: "var(--t-muted)", marginBottom: "0.5rem" }}>
                  Projeto (Opcional)
                </label>
                <select
                  value={chargeProjectId}
                  onChange={(e) => setChargeProjectId(e.target.value)}
                  style={{ width: "100%", height: "4rem", padding: "0 0.8rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.15rem", outline: "none" }}
                >
                  <option value="">Geral da Conta</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={isPending}
                onClick={handleAddPendingCharge}
                style={{
                  height: "4rem",
                  padding: "0 1.6rem",
                  backgroundColor: "var(--accent)",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "0.2rem",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.2rem",
                  fontWeight: 700,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                + Adicionar
              </button>
            </div>

            {/* Lista de Lançamentos Pendentes */}
            {pendingCharges.filter((pc) => pc.status === "PENDING").length > 0 ? (
              <div style={{ overflowX: "auto", marginBottom: "2.2rem" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "1.2rem", fontFamily: "var(--_font-accent)" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--st-medium)", color: "var(--t-muted)", fontSize: "1rem", textTransform: "uppercase" }}>
                      <th style={{ padding: "0.8rem", textAlign: "left" }}>Descrição</th>
                      <th style={{ padding: "0.8rem", textAlign: "left" }}>Competência</th>
                      <th style={{ padding: "0.8rem", textAlign: "right" }}>Valor</th>
                      <th style={{ padding: "0.8rem", textAlign: "center" }}>Status</th>
                      <th style={{ padding: "0.8rem", textAlign: "right" }}>Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingCharges
                      .filter((pc) => pc.status === "PENDING")
                      .map((pc) => (
                        <tr key={pc.id} style={{ borderBottom: "1px solid var(--st-medium)" }}>
                          <td style={{ padding: "1rem 0.8rem", color: "var(--t-bright)" }}>
                            {pc.description}
                            {pc.projectName && (
                              <span style={{ color: "var(--t-muted)", marginLeft: "0.6rem", fontSize: "1.05rem" }}>
                                ({pc.projectName})
                              </span>
                            )}
                          </td>
                          <td style={{ padding: "1rem 0.8rem", color: "var(--t-medium)" }}>
                            {pc.billingMonth ? formatMonthBr(pc.billingMonth) : "Próxima Fatura Aberta"}
                          </td>
                          <td style={{ padding: "1rem 0.8rem", textAlign: "right", color: "var(--t-bright)", fontWeight: 700 }}>
                            R$ {Number(pc.amount).toFixed(2).replace(".", ",")}
                          </td>
                          <td style={{ padding: "1rem 0.8rem", textAlign: "center" }}>
                            <span style={{ padding: "0.2rem 0.6rem", fontSize: "0.95rem", borderRadius: "0.2rem", backgroundColor: "rgba(59, 130, 246, 0.1)", color: "#3b82f6", border: "1px solid rgba(59, 130, 246, 0.3)" }}>
                              PENDENTE
                            </span>
                          </td>
                          <td style={{ padding: "1rem 0.8rem", textAlign: "right" }}>
                            <button
                              type="button"
                              disabled={isPending}
                              onClick={() => handleDeletePendingCharge(pc.id)}
                              style={{
                                padding: "0.35rem 0.9rem",
                                fontSize: "1.05rem",
                                backgroundColor: "rgba(239, 68, 68, 0.1)",
                                color: "#ef4444",
                                border: "1px solid rgba(239, 68, 68, 0.35)",
                                borderRadius: "0.2rem",
                                cursor: "pointer",
                                fontFamily: "var(--_font-accent)",
                                fontWeight: 600,
                              }}
                            >
                              Remover
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p style={{ color: "var(--t-muted)", fontSize: "1.2rem", margin: "0 0 2rem 0", fontStyle: "italic" }}>
                Nenhum lançamento avulso pendente na fila para este cliente.
              </p>
            )}

            {/* Fechamento Manual da Fatura Mensal Consolidada */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1.5rem",
                padding: "1.8rem 2rem",
                backgroundColor: "var(--base)",
                border: "1px dashed var(--accent)",
                borderRadius: "0.3rem",
              }}
            >
              <div>
                <span style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.05rem", textTransform: "uppercase", color: "var(--accent)", fontWeight: 700, marginBottom: "0.3rem" }}>
                  Fechamento Mensal Consolidado (Dia Fixo {billingDay})
                </span>
                {nextCyclePreview ? (
                  <p style={{ margin: 0, fontSize: "1.2rem", color: "var(--t-medium)", fontFamily: "var(--_font-accent)" }}>
                    Próximo ciclo aberto: <strong style={{ color: "var(--t-bright)" }}>{formatMonthBr(nextCyclePreview.billingMonth)}</strong>{" "}
                    ({nextCyclePreview.items.length} item(ns), total previsto{" "}
                    <strong style={{ color: "var(--accent)" }}>
                      R$ {nextCyclePreview.totalAmount.toFixed(2).replace(".", ",")}
                    </strong>
                    ).
                  </p>
                ) : (
                  <p style={{ margin: 0, fontSize: "1.2rem", color: "var(--t-muted)", fontFamily: "var(--_font-accent)" }}>
                    Consolida Sustentação ativa + Parcelas do mês + Lançamentos pendentes em 1 única cobrança Asaas.
                  </p>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
                <input
                  type="month"
                  value={closingMonth}
                  onChange={(e) => setClosingMonth(e.target.value)}
                  style={{ height: "4.2rem", padding: "0 1.2rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem", outline: "none" }}
                />
                <button
                  type="button"
                  disabled={isPending || isClosingInvoice}
                  onClick={handleCloseMonthlyInvoiceNow}
                  style={{
                    height: "4.2rem",
                    padding: "0 1.8rem",
                    backgroundColor: "#10b981",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "0.2rem",
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.2rem",
                    fontWeight: 700,
                    cursor: isClosingInvoice ? "not-allowed" : "pointer",
                  }}
                >
                  {isClosingInvoice ? "Fechando..." : "Fechar Fatura do Mês Agora"}
                </button>
              </div>
            </div>
          </div>

          {/* Seção 3: Histórico de Faturas Emitidas */}
          <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", padding: "3rem", borderRadius: "0.4rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
              <div>
                <h3 style={{ fontSize: "1.8rem", fontWeight: 700, color: "var(--t-bright)", margin: "0 0 0.5rem 0" }}>
                  Faturas Emitidas (#INV-XXXXXX)
                </h3>
                <p style={{ fontSize: "1.2rem", color: "var(--t-muted)", margin: 0 }}>
                  Faturas consolidadas emitidas no ecossistema MindSite via Asaas.
                </p>
              </div>
            </div>

            {clientInvoices.length === 0 ? (
              <p style={{ color: "var(--t-muted)", fontSize: "1.2rem", margin: 0, fontStyle: "italic" }}>
                Nenhuma fatura oficial emitida até o momento para este cliente.
              </p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "1.2rem", fontFamily: "var(--_font-accent)" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--st-medium)", color: "var(--t-muted)", fontSize: "1rem", textTransform: "uppercase" }}>
                      <th style={{ padding: "0.8rem", textAlign: "left" }}>Fatura Oficial</th>
                      <th style={{ padding: "0.8rem", textAlign: "left" }}>Vencimento</th>
                      <th style={{ padding: "0.8rem", textAlign: "right" }}>Valor Consolidado</th>
                      <th style={{ padding: "0.8rem", textAlign: "center" }}>Status</th>
                      <th style={{ padding: "0.8rem", textAlign: "right" }}>Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clientInvoices.map((inv) => {
                      const isPaid = inv.status === "PAID";
                      const isOverdue = inv.status === "OVERDUE";
                      return (
                        <tr key={inv.id} style={{ borderBottom: "1px solid var(--st-medium)" }}>
                          <td style={{ padding: "1rem 0.8rem" }}>
                            <span style={{
                              fontFamily: "var(--_font-mono, monospace)",
                              fontSize: "1.15rem",
                              fontWeight: 700,
                              color: "var(--accent)",
                              backgroundColor: "rgba(0, 43, 186, 0.08)",
                              border: "1px solid rgba(0, 43, 186, 0.25)",
                              padding: "0.2rem 0.7rem",
                              borderRadius: "0.2rem",
                              display: "inline-block",
                            }}>
                              [ #{inv.invoiceNumber} ]
                            </span>
                            {inv.billingMonth ? (
                              <span style={{ marginLeft: "0.6rem", fontSize: "1rem", color: "var(--t-muted)", fontFamily: "var(--_font-accent)" }}>
                                ({formatMonthBr(inv.billingMonth)})
                              </span>
                            ) : inv.isStandalone ? (
                              <span style={{ marginLeft: "0.6rem", fontSize: "0.95rem", color: "#f59e0b", fontFamily: "var(--_font-accent)" }}>
                                AVULSA
                              </span>
                            ) : null}
                          </td>
                          <td style={{ padding: "1rem 0.8rem", color: "var(--t-medium)" }}>
                            {editingInvoiceId === inv.id && !isPaid ? (
                              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem" }}>
                                <input
                                  type="date"
                                  value={editingInvoiceDate}
                                  onChange={(e) => setEditingInvoiceDate(e.target.value)}
                                  style={{
                                    height: "3.2rem",
                                    padding: "0 0.8rem",
                                    backgroundColor: "var(--base)",
                                    border: "1px solid var(--accent)",
                                    color: "var(--t-bright)",
                                    fontFamily: "var(--_font-accent)",
                                    fontSize: "1.1rem",
                                    borderRadius: "0.2rem",
                                    outline: "none",
                                  }}
                                />
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() => handleSaveInvoiceDueDate(inv.id)}
                                  title="Salvar vencimento"
                                  style={{
                                    height: "3.2rem",
                                    padding: "0 0.8rem",
                                    backgroundColor: "var(--accent)",
                                    border: "none",
                                    color: "#ffffff",
                                    fontFamily: "var(--_font-accent)",
                                    fontSize: "1.1rem",
                                    fontWeight: 700,
                                    borderRadius: "0.2rem",
                                    cursor: "pointer",
                                  }}
                                >
                                  ✓
                                </button>
                                <button
                                  type="button"
                                  disabled={isPending}
                                  onClick={() => setEditingInvoiceId(null)}
                                  title="Cancelar"
                                  style={{
                                    height: "3.2rem",
                                    padding: "0 0.8rem",
                                    backgroundColor: "var(--base)",
                                    border: "1px solid var(--st-medium)",
                                    color: "var(--t-muted)",
                                    fontFamily: "var(--_font-accent)",
                                    fontSize: "1.1rem",
                                    borderRadius: "0.2rem",
                                    cursor: "pointer",
                                  }}
                                >
                                  ✕
                                </button>
                              </div>
                            ) : (
                              <div style={{ display: "inline-flex", alignItems: "center", gap: "0.6rem" }}>
                                <span>{new Date(inv.dueDate).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}</span>
                                {!isPaid && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingInvoiceId(inv.id);
                                      setEditingInvoiceDate(toBrasiliaInputDate(inv.dueDate));
                                    }}
                                    title="Editar data de vencimento da fatura"
                                    style={{
                                      padding: "0.2rem 0.6rem",
                                      fontSize: "1rem",
                                      backgroundColor: "var(--base)",
                                      color: "var(--t-bright)",
                                      border: "1px solid var(--st-medium)",
                                      borderRadius: "0.2rem",
                                      cursor: "pointer",
                                      fontFamily: "var(--_font-accent)",
                                    }}
                                  >
                                    ✎
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: "1rem 0.8rem", textAlign: "right", color: "var(--t-bright)", fontWeight: 700 }}>
                            R$ {Number(inv.totalAmount).toFixed(2).replace(".", ",")}
                          </td>
                          <td style={{ padding: "1rem 0.8rem", textAlign: "center" }}>
                            <span style={{
                              padding: "0.2rem 0.6rem",
                              fontSize: "0.95rem",
                              borderRadius: "0.2rem",
                              backgroundColor: isPaid ? "rgba(16, 185, 129, 0.1)" : isOverdue ? "rgba(239, 68, 68, 0.1)" : "rgba(245, 158, 11, 0.1)",
                              color: isPaid ? "#10b981" : isOverdue ? "#ef4444" : "#f59e0b",
                              border: `1px solid ${isPaid ? "rgba(16, 185, 129, 0.3)" : isOverdue ? "rgba(239, 68, 68, 0.3)" : "rgba(245, 158, 11, 0.3)"}`,
                            }}>
                              {isPaid ? "PAGO" : isOverdue ? "VENCIDO" : "PENDENTE"}
                            </span>
                          </td>
                          <td style={{ padding: "1rem 0.8rem", textAlign: "right" }}>
                            <div style={{ display: "inline-flex", gap: "0.6rem", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center" }}>
                              {inv.receiptUrl && (
                                <a
                                  href={inv.receiptUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    padding: "0.4rem 0.8rem",
                                    fontSize: "1rem",
                                    color: "#10b981",
                                    border: "1px solid rgba(16, 185, 129, 0.3)",
                                    borderRadius: "0.2rem",
                                    textDecoration: "none",
                                    fontWeight: 600,
                                  }}
                                >
                                  Comprovante
                                </a>
                              )}
                              {!isPaid && inv.status !== "CANCELLED" && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isPending}
                                    onClick={() => handleOpenSettleInvoiceModal(inv)}
                                    style={{
                                      padding: "0.4rem 0.9rem",
                                      fontSize: "1rem",
                                      backgroundColor: "rgba(16, 185, 129, 0.12)",
                                      color: "#10b981",
                                      border: "1px solid rgba(16, 185, 129, 0.35)",
                                      borderRadius: "0.2rem",
                                      cursor: "pointer",
                                      fontFamily: "var(--_font-accent)",
                                      fontWeight: 700,
                                    }}
                                  >
                                    Dar Baixa
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isPending || resendingInvoiceId === inv.id}
                                    onClick={() => handleResendInvoiceEmail(inv.id)}
                                    style={{
                                      padding: "0.4rem 0.9rem",
                                      fontSize: "1rem",
                                      backgroundColor: "var(--base)",
                                      color: "var(--t-bright)",
                                      border: "1px solid var(--st-medium)",
                                      borderRadius: "0.2rem",
                                      cursor: "pointer",
                                      fontFamily: "var(--_font-accent)",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {resendingInvoiceId === inv.id ? "Enviando..." : "Reenviar E-mail"}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isPending || cancellingInvoiceId === inv.id}
                                    onClick={() => handleCancelInvoice(inv.id, inv.invoiceNumber)}
                                    style={{
                                      padding: "0.4rem 0.9rem",
                                      fontSize: "1rem",
                                      backgroundColor: "rgba(239, 68, 68, 0.1)",
                                      color: "#ef4444",
                                      border: "1px solid rgba(239, 68, 68, 0.35)",
                                      borderRadius: "0.2rem",
                                      cursor: "pointer",
                                      fontFamily: "var(--_font-accent)",
                                      fontWeight: 600,
                                    }}
                                  >
                                    {cancellingInvoiceId === inv.id ? "Cancelando..." : "Cancelar"}
                                  </button>
                                </>
                              )}
                              {inv.bankSlipUrl && !isPaid && inv.status !== "CANCELLED" && (
                                <a
                                  href={inv.bankSlipUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    padding: "0.4rem 0.8rem",
                                    fontSize: "1rem",
                                    backgroundColor: "var(--base)",
                                    color: "var(--accent)",
                                    border: "1px solid var(--accent)",
                                    borderRadius: "0.2rem",
                                    textDecoration: "none",
                                    fontWeight: 600,
                                  }}
                                >
                                  Boleto PDF
                                </a>
                              )}
                              {(inv.checkoutUrl || inv.gatewayInvoiceUrl) && !isPaid && inv.status !== "CANCELLED" && (
                                <a
                                  href={inv.checkoutUrl || inv.gatewayInvoiceUrl || "#"}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    padding: "0.4rem 0.8rem",
                                    fontSize: "1rem",
                                    backgroundColor: "var(--accent)",
                                    color: "#ffffff",
                                    borderRadius: "0.2rem",
                                    textDecoration: "none",
                                    fontWeight: 600,
                                  }}
                                >
                                  Fatura Asaas
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Rodapé com Ações */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "2rem", paddingTop: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "1.2rem" }}>
              <button
                type="button"
                onClick={handleResendAccessInvite}
                disabled={isResendingInvite}
                style={{
                  padding: "1.2rem 2rem",
                  backgroundColor: "transparent",
                  color: "var(--accent)",
                  border: "1px solid var(--accent)",
                  borderRadius: "0.4rem",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.3rem",
                  fontWeight: 600,
                  cursor: isResendingInvite ? "not-allowed" : "pointer",
                  opacity: isResendingInvite ? 0.6 : 1,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.8rem"
                }}
              >
                {isResendingInvite ? "Enviando link..." : "✉️ Reenviar Link de Acesso (72h)"}
              </button>

              <button
                type="button"
                onClick={() => setIsPasswordModalOpen(true)}
                style={{
                  padding: "1.2rem 2rem",
                  backgroundColor: "transparent",
                  color: "#f59e0b",
                  border: "1px solid #f59e0b",
                  borderRadius: "0.4rem",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.3rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.8rem"
                }}
              >
                🔑 Redefinir Senha do Cliente
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "1.5rem" }}>
              <Link
                href="/admin/clients"
                style={{
                  padding: "1.2rem 2rem",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.3rem",
                  color: "var(--t-medium)",
                  textDecoration: "none"
                }}
              >
                Cancelar
              </Link>

              <button
                type="submit"
                disabled={isPending}
                className="btn btn-default-icon btn-default-accent"
                style={{ height: "4.8rem", padding: "0 2.5rem", fontSize: "1.4rem" }}
              >
                {isPending ? "Salvando..." : "Salvar Alterações"}
              </button>
            </div>
          </div>
        </form>

        {/* MODAL: ADICIONAR NOVO PROJETO */}
        {isNewProjectModalOpen && (
          <div style={{ position: "fixed", inset: 0, zIndex: 10000, backgroundColor: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
            <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", maxWidth: "680px", width: "100%", maxHeight: "90vh", overflowY: "auto", padding: "3rem", borderRadius: "0.4rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "2rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: 0 }}>
                  + Adicionar Novo Projeto ao Cliente
                </h3>
                <button
                  type="button"
                  onClick={() => setIsNewProjectModalOpen(false)}
                  style={{ background: "none", border: "none", color: "var(--t-muted)", fontSize: "2rem", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
              <p style={{ fontSize: "1.3rem", color: "var(--t-medium)", margin: "0 0 2rem 0" }}>
                Cadastre o escopo, cronograma de setup e plano de sustentação deste projeto.
              </p>

              <form onSubmit={handleCreateProject} className="form" style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                {/* 1. Dados do Projeto */}
                <div style={{ padding: "1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", borderRadius: "0.4rem" }}>
                  <span style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--accent)", fontWeight: 700, marginBottom: "1.2rem" }}>
                    1. Identificação do Projeto
                  </span>
                  <div style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
                    <div>
                      <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                        Nome do Projeto *
                      </label>
                      <input
                        type="text"
                        required
                        value={newProjName}
                        onChange={(e) => setNewProjName(e.target.value)}
                        placeholder="Ex: Plataforma E-commerce, Landing Page Institucional"
                        style={{ width: "100%", height: "4.2rem", padding: "0 1.4rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                        Domínio Oficial (URL)
                      </label>
                      <input
                        type="text"
                        value={newProjDomain}
                        onChange={(e) => setNewProjDomain(e.target.value)}
                        placeholder="Ex: www.cliente.com.br"
                        style={{ width: "100%", height: "4.2rem", padding: "0 1.4rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                      />
                    </div>

                    <div>
                      <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                        Descrição Detalhada do Escopo
                      </label>
                      <textarea
                        rows={3}
                        value={newProjDesc}
                        onChange={(e) => setNewProjDesc(e.target.value)}
                        placeholder="Ex: Desenvolvimento completo de front-end e back-end, integração com gateways de pagamento e entrega de CMS."
                        style={{ width: "100%", padding: "1rem 1.4rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Custo de Setup & Parcelamento Dinâmico */}
                <div style={{ padding: "1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", borderRadius: "0.4rem" }}>
                  <span style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--accent)", fontWeight: 700, marginBottom: "1.2rem" }}>
                    2. Custo de Setup & Parcelamento
                  </span>

                  <div style={{ marginBottom: "1.5rem" }}>
                    <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                      Valor Total Contratado (Setup / Implantação) - R$
                    </label>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      value={newProjSetup === 0 ? "" : newProjSetup}
                      onChange={(e) => setNewProjSetup(parseFloat(e.target.value) || 0)}
                      placeholder="0,00"
                      style={{ width: "100%", height: "4.2rem", padding: "0 1.4rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.4rem", fontWeight: 700, outline: "none" }}
                    />
                  </div>

                  {newProjSetup > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: "1.2rem" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem", padding: "1rem 1.2rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", borderRadius: "0.3rem" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap", fontSize: "1.2rem", fontFamily: "var(--_font-accent)" }}>
                          <div>
                            <span style={{ color: "var(--t-muted)" }}>Total Setup: </span>
                            <strong style={{ color: "var(--t-bright)" }}>R$ {newProjSetup.toFixed(2).replace(".", ",")}</strong>
                          </div>
                          <span style={{ color: "var(--st-medium)" }}>|</span>
                          <div>
                            <span style={{ color: "var(--t-muted)" }}>Parcelado: </span>
                            <strong style={{ color: "#10b981" }}>
                              R$ {newProjInstallments.reduce((sum, i) => sum + (Number(i.amount) || 0), 0).toFixed(2).replace(".", ",")}
                            </strong>
                          </div>
                          
                          {/* Badge de Validação em Tempo Real */}
                          {(() => {
                            const allocated = newProjInstallments.reduce((sum, i) => sum + (Number(i.amount) || 0), 0);
                            const remaining = Math.round((newProjSetup - allocated) * 100) / 100;
                            const isMatch = Math.abs(remaining) === 0;

                            return (
                              <span
                                style={{
                                  fontFamily: "var(--_font-accent)",
                                  fontSize: "1.1rem",
                                  fontWeight: 700,
                                  padding: "0.3rem 0.8rem",
                                  borderRadius: "0.2rem",
                                  backgroundColor: isMatch ? "rgba(16, 185, 129, 0.15)" : remaining > 0 ? "rgba(245, 158, 11, 0.15)" : "rgba(239, 68, 68, 0.15)",
                                  color: isMatch ? "#10b981" : remaining > 0 ? "#f59e0b" : "#ef4444",
                                  border: `1px solid ${isMatch ? "rgba(16, 185, 129, 0.4)" : remaining > 0 ? "rgba(245, 158, 11, 0.4)" : "rgba(239, 68, 68, 0.4)"}`,
                                }}
                              >
                                {isMatch
                                  ? "✓ Montante a receber definido"
                                  : remaining > 0
                                  ? `Parcelas a definir: R$ ${remaining.toFixed(2).replace(".", ",")}`
                                  : `Excedido em R$ ${Math.abs(remaining).toFixed(2).replace(".", ",")}`}
                              </span>
                            );
                          })()}
                        </div>

                        <button
                          type="button"
                          onClick={handleAddDynamicInstallment}
                          style={{
                            padding: "0.5rem 1.2rem",
                            fontSize: "1.1rem",
                            backgroundColor: "transparent",
                            color: "var(--accent)",
                            border: "1px solid var(--accent)",
                            borderRadius: "0.3rem",
                            cursor: "pointer",
                            fontFamily: "var(--_font-accent)",
                            fontWeight: 700,
                          }}
                        >
                          + Adicionar Parcela / Balão
                        </button>
                      </div>

                      {/* Gerador rápido por Mês Inicial (alinhado ao billingDay do cliente) */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "0.8rem",
                          padding: "1rem 1.2rem",
                          backgroundColor: "var(--base-tint)",
                          border: "1px solid var(--st-medium)",
                          borderRadius: "0.3rem",
                        }}
                      >
                        <span style={{ fontFamily: "var(--_font-accent)", fontSize: "1.1rem", color: "var(--t-medium)", fontWeight: 600 }}>
                          Gerar no dia {billingDay}:
                        </span>
                        <input
                          type="month"
                          value={newProjGenStartMonth}
                          onChange={(e) => setNewProjGenStartMonth(e.target.value)}
                          style={{ height: "3.4rem", padding: "0 0.8rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.15rem" }}
                        />
                        <input
                          type="number"
                          min={1}
                          max={36}
                          value={newProjGenCount}
                          onChange={(e) => setNewProjGenCount(parseInt(e.target.value, 10) || 1)}
                          placeholder="Qtd"
                          style={{ width: "75px", height: "3.4rem", padding: "0 0.8rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.15rem" }}
                        />
                        <button
                          type="button"
                          onClick={handleGenerateNewProjInstallments}
                          style={{
                            height: "3.4rem",
                            padding: "0 1.2rem",
                            backgroundColor: "var(--accent)",
                            color: "#ffffff",
                            border: "none",
                            borderRadius: "0.2rem",
                            fontFamily: "var(--_font-accent)",
                            fontSize: "1.1rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Gerar Parcelas
                        </button>
                      </div>

                      {newProjInstallments.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                          {newProjInstallments.map((inst, idx) => (
                            <div key={idx} style={{ display: "grid", gridTemplateColumns: "2fr 1.5fr 1.5fr auto", gap: "0.8rem", alignItems: "center" }}>
                              <input
                                type="text"
                                value={inst.description}
                                onChange={(e) => handleUpdateDynamicInstallment(idx, "description", e.target.value)}
                                placeholder="Descrição da parcela (Ex: Entrada, Parcela 2)"
                                style={{ height: "3.8rem", padding: "0 1rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem" }}
                              />
                              <input
                                type="date"
                                value={inst.scheduledDate}
                                onChange={(e) => handleUpdateDynamicInstallment(idx, "scheduledDate", e.target.value)}
                                style={{ height: "3.8rem", padding: "0 1rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem" }}
                              />
                              <input
                                type="number"
                                step="any"
                                min="0"
                                value={inst.amount === 0 ? "" : inst.amount}
                                onChange={(e) => handleUpdateDynamicInstallment(idx, "amount", parseFloat(e.target.value) || 0)}
                                placeholder="Valor (R$)"
                                style={{ height: "3.8rem", padding: "0 1rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.2rem", textAlign: "right" }}
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveDynamicInstallment(idx)}
                                style={{ background: "none", border: "none", color: "#ef4444", fontSize: "1.6rem", cursor: "pointer", padding: "0 0.5rem" }}
                                title="Remover Parcela"
                              >
                                ✕
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 3. Plano de Sustentação Mensal */}
                <div style={{ padding: "1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", borderRadius: "0.4rem" }}>
                  <span style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--accent)", fontWeight: 700, marginBottom: "1.2rem" }}>
                    3. Plano de Sustentação Mensal
                  </span>
                  <div style={{ display: "grid", gridTemplateColumns: newProjSustPlan === "CUSTOM" ? "1.5fr 1fr 1fr" : newProjSustPlan !== "NONE" ? "1fr 1fr" : "1fr", gap: "1.4rem" }}>
                    <div>
                      <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                        Plano Selecionado
                      </label>
                      <select
                        value={newProjSustPlan}
                        onChange={(e) => setNewProjSustPlan(e.target.value as "NONE" | "ESSENTIAL" | "DEVELOPMENT" | "ADVANCED" | "CUSTOM")}
                        style={{ width: "100%", height: "4.2rem", padding: "0 1.2rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                      >
                        <option value="NONE">Nenhum (Somente Setup)</option>
                        <option value="ESSENTIAL">Essential: R$ 100,00 / mês</option>
                        <option value="DEVELOPMENT">Development: R$ 300,00 / mês</option>
                        <option value="ADVANCED">Advanced: R$ 700,00 / mês</option>
                        <option value="CUSTOM">Customizado (Definir valor manual)</option>
                      </select>
                    </div>

                    {newProjSustPlan === "CUSTOM" && (
                      <div>
                        <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                          Valor Mensal Customizado (R$) *
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={newProjCustomAmount === "" || newProjCustomAmount === 0 ? "" : newProjCustomAmount}
                          onChange={(e) => setNewProjCustomAmount(e.target.value === "" ? "" : parseFloat(e.target.value) || 0)}
                          placeholder="Ex: 450,00"
                          style={{ width: "100%", height: "4.2rem", padding: "0 1.2rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--accent)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", fontWeight: 700, outline: "none" }}
                        />
                      </div>
                    )}

                    {newProjSustPlan !== "NONE" && (
                      <div>
                        <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                          Início da Vigência Mensal
                        </label>
                        <input
                          type="date"
                          value={newProjSustStartDate}
                          onChange={(e) => setNewProjSustStartDate(e.target.value)}
                          style={{ width: "100%", height: "4.2rem", padding: "0 1.2rem", backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                        />
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "1.5rem", marginTop: "1rem" }}>
                  <button
                    type="button"
                    onClick={() => setIsNewProjectModalOpen(false)}
                    style={{ padding: "1rem 2rem", background: "none", border: "none", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", color: "var(--t-medium)", cursor: "pointer" }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="btn btn-default-icon btn-default-accent"
                    style={{ height: "4.6rem", padding: "0.4rem 0.4rem 0.4rem 1.6rem", fontSize: "1.3rem" }}
                  >
                    <span className="btn-caption">{isPending ? "Criando..." : "Criar Projeto Completo"}</span>
                    <i className="btn-icon" style={{ width: "3.4rem", height: "3.4rem" }}>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" width="14" height="14" fill="currentColor">
                        <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                      </svg>
                    </i>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ADICIONAR NOVA PARCELA */}
        {newInstallmentContractId && (
          <div style={{ position: "fixed", inset: 0, zIndex: 10000, backgroundColor: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
            <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", maxWidth: "480px", width: "100%", padding: "3.5rem", borderRadius: "0.4rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "2rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: 0 }}>
                  + Adicionar Nova Parcela
                </h3>
                <button
                  type="button"
                  onClick={() => setNewInstallmentContractId(null)}
                  style={{ background: "none", border: "none", color: "var(--t-muted)", fontSize: "2rem", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
              <p style={{ fontSize: "1.3rem", color: "var(--t-medium)", margin: "0 0 2rem 0" }}>
                Adicione uma nova parcela de setup ou taxa de serviço extra a este contrato.
              </p>

              <form onSubmit={handleAddInstallment} className="form" style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                    Descrição da Parcela / Etapa
                  </label>
                  <input
                    type="text"
                    value={instDesc}
                    onChange={(e) => setInstDesc(e.target.value)}
                    placeholder="Ex: Parcela 03 - Entrega Módulo Blog"
                    style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem" }}>
                  <div>
                    <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                      Valor (R$) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={instAmount}
                      onChange={(e) => setInstAmount(e.target.value)}
                      placeholder="0.00"
                      style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.4rem", outline: "none" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                      Vencimento *
                    </label>
                    <input
                      type="date"
                      required
                      value={instDate}
                      onChange={(e) => setInstDate(e.target.value)}
                      style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "1.5rem", marginTop: "1rem" }}>
                  <button
                    type="button"
                    onClick={() => setNewInstallmentContractId(null)}
                    style={{ padding: "1rem 2rem", background: "none", border: "none", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", color: "var(--t-medium)", cursor: "pointer" }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="btn btn-default-icon btn-default-accent"
                    style={{ height: "4.6rem", padding: "0.4rem 0.4rem 0.4rem 1.6rem", fontSize: "1.3rem" }}
                  >
                    <span className="btn-caption">{isPending ? "Adicionando..." : "Salvar Parcela"}</span>
                    <i className="btn-icon" style={{ width: "3.4rem", height: "3.4rem" }}>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" width="14" height="14" fill="currentColor">
                        <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                      </svg>
                    </i>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL UNIFICADO: EMITIR FATURA IMEDIATA */}
        <IssueInvoiceModal
          isOpen={isInvoiceModalOpen}
          onClose={() => setIsInvoiceModalOpen(false)}
          userId={resolvedParams.id}
          clientLabel={companyName || fullName || primaryEmail}
          sustainabilityDetails={clientSustainabilityDetails}
          pendingInstallments={clientPendingInstallments}
          onSuccess={async (invNum, msg) => {
            showNotification(msg || `Fatura #${invNum} emitida e enviada por e-mail!`);
            await reloadClient();
          }}
          onError={(err) => showNotification(err, "error")}
        />

        {/* MODAL: DAR BAIXA EM PARCELA DE CONTRATO (DATA RETROATIVA + MÉTODO) */}
        {settlingInstallment && (
          <div style={{ position: "fixed", inset: 0, zIndex: 10000, backgroundColor: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
            <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", maxWidth: "480px", width: "100%", padding: "3.5rem", borderRadius: "0.4rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "2rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: 0 }}>
                  Liquidar Parcela #{settlingInstallment.installmentNumber}
                </h3>
                <button
                  type="button"
                  onClick={() => setSettlingInstallment(null)}
                  style={{ background: "none", border: "none", color: "var(--t-muted)", fontSize: "2rem", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
              <p style={{ fontSize: "1.3rem", color: "var(--t-medium)", margin: "0 0 2rem 0" }}>
                Confirme a data efetiva do pagamento de <strong style={{ color: "var(--t-bright)" }}>{settlingInstallment.description}</strong>{" "}
                (<strong style={{ color: "var(--accent)" }}>R$ {settlingInstallment.amount.toFixed(2).replace(".", ",")}</strong>) para contabilização no Fluxo Realizado.
              </p>

              <form onSubmit={handleConfirmSettleInstallment} className="form" style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem", fontWeight: 700 }}>
                    Data Efetiva do Pagamento *
                  </label>
                  <input
                    type="date"
                    required
                    value={installmentPaymentDate}
                    onChange={(e) => setInstallmentPaymentDate(e.target.value)}
                    style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.4rem", outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem", fontWeight: 700 }}>
                    Método de Pagamento *
                  </label>
                  <select
                    value={installmentPaymentMethod}
                    onChange={(e) => setInstallmentPaymentMethod(e.target.value as PaymentMethod)}
                    style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                  >
                    <option value="PIX">PIX</option>
                    <option value="MANUAL_TRANSFER">Transferência Manual / TED</option>
                    <option value="CREDIT_CARD">Cartão de Crédito</option>
                    <option value="BOLETO">Boleto Bancário</option>
                  </select>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "1.5rem", marginTop: "1rem" }}>
                  <button
                    type="button"
                    onClick={() => setSettlingInstallment(null)}
                    style={{ padding: "1rem 2rem", background: "none", border: "none", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", color: "var(--t-medium)", cursor: "pointer" }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="btn btn-default-icon btn-default-accent"
                    style={{ height: "4.6rem", padding: "0.4rem 0.4rem 0.4rem 1.8rem", fontSize: "1.3rem" }}
                  >
                    <span className="btn-caption">{isPending ? "Liquidando..." : "Confirmar Baixa"}</span>
                    <i className="btn-icon" style={{ width: "3.4rem", height: "3.4rem" }}>✓</i>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: DAR BAIXA EM FATURA EMITIDA (#INV-XXXXXX) */}
        {settlingInvoice && (
          <div style={{ position: "fixed", inset: 0, zIndex: 10000, backgroundColor: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
            <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", maxWidth: "480px", width: "100%", padding: "3.5rem", borderRadius: "0.4rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "2rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: 0 }}>
                  Dar Baixa na Fatura #{settlingInvoice.invoiceNumber}
                </h3>
                <button
                  type="button"
                  onClick={() => setSettlingInvoice(null)}
                  style={{ background: "none", border: "none", color: "var(--t-muted)", fontSize: "2rem", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
              <p style={{ fontSize: "1.3rem", color: "var(--t-medium)", margin: "0 0 2rem 0" }}>
                Confirme a data de recebimento e método de pagamento da fatura{" "}
                <strong style={{ color: "var(--accent)", fontFamily: "var(--_font-mono, monospace)" }}>
                  [ #{settlingInvoice.invoiceNumber} ]
                </strong>{" "}
                no valor de <strong style={{ color: "var(--t-bright)" }}>R$ {settlingInvoice.totalAmount.toFixed(2).replace(".", ",")}</strong>.
              </p>

              <form onSubmit={handleConfirmSettleInvoice} className="form" style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem", fontWeight: 700 }}>
                    Data Efetiva do Pagamento *
                  </label>
                  <input
                    type="date"
                    required
                    value={invoicePaymentDate}
                    onChange={(e) => setInvoicePaymentDate(e.target.value)}
                    style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.4rem", outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem", fontWeight: 700 }}>
                    Método de Pagamento *
                  </label>
                  <select
                    value={invoicePaymentMethod}
                    onChange={(e) => setInvoicePaymentMethod(e.target.value as PaymentMethod)}
                    style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                  >
                    <option value="PIX">PIX</option>
                    <option value="MANUAL_TRANSFER">Transferência Manual / TED</option>
                    <option value="CREDIT_CARD">Cartão de Crédito</option>
                    <option value="BOLETO">Boleto Bancário</option>
                  </select>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "1.5rem", marginTop: "1rem" }}>
                  <button
                    type="button"
                    onClick={() => setSettlingInvoice(null)}
                    style={{ padding: "1rem 2rem", background: "none", border: "none", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", color: "var(--t-medium)", cursor: "pointer" }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="btn btn-default-icon btn-default-accent"
                    style={{ height: "4.6rem", padding: "0.4rem 0.4rem 0.4rem 1.8rem", fontSize: "1.3rem" }}
                  >
                    <span className="btn-caption">{isPending ? "Liquidando..." : "Confirmar Baixa"}</span>
                    <i className="btn-icon" style={{ width: "3.4rem", height: "3.4rem" }}>✓</i>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: REDEFINIR SENHA DO CLIENTE */}
        {isPasswordModalOpen && (
          <div style={{ position: "fixed", inset: 0, zIndex: 10000, backgroundColor: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
            <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", maxWidth: "480px", width: "100%", padding: "3.5rem", borderRadius: "0.4rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "2rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: 0 }}>
                  Redefinir Senha do Cliente
                </h3>
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  style={{ background: "none", border: "none", color: "var(--t-muted)", fontSize: "2rem", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
              <p style={{ fontSize: "1.3rem", color: "var(--t-medium)", margin: "0 0 2rem 0" }}>
                Atualize a senha de acesso de <strong style={{ color: "var(--t-bright)" }}>{fullName || primaryEmail}</strong> no Supabase Auth.
              </p>

              <form onSubmit={handleResetPassword} className="form" style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                    Nova Senha de Acesso *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.4rem", outline: "none" }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "1.5rem", marginTop: "1rem" }}>
                  <button
                    type="button"
                    onClick={() => setIsPasswordModalOpen(false)}
                    style={{ padding: "1rem 2rem", background: "none", border: "none", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", color: "var(--t-medium)", cursor: "pointer" }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="btn btn-default-icon btn-default-accent"
                    style={{ height: "4.6rem", padding: "0.4rem 0.4rem 0.4rem 1.6rem", fontSize: "1.3rem" }}
                  >
                    <span className="btn-caption">{isPending ? "Atualizando..." : "Salvar Nova Senha"}</span>
                    <i className="btn-icon" style={{ width: "3.4rem", height: "3.4rem" }}>
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18 18" width="14" height="14" fill="currentColor">
                        <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                      </svg>
                    </i>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: EDITAR PROJETO (NOME, DOMÍNIO E DESCRIÇÃO) */}
        {editingProject && (
          <div style={{ position: "fixed", inset: 0, zIndex: 10000, backgroundColor: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
            <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", maxWidth: "560px", width: "100%", padding: "3.5rem", borderRadius: "0.4rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem" }}>
                <h3 style={{ fontSize: "2rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: 0 }}>
                  ✎ Editar Projeto
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingProject(null)}
                  style={{ background: "none", border: "none", color: "var(--t-muted)", fontSize: "2rem", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveEditProject} className="form" style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                    Nome do Projeto *
                  </label>
                  <input
                    type="text"
                    required
                    value={editProjName}
                    onChange={(e) => setEditProjName(e.target.value)}
                    placeholder="Ex: Website Institucional"
                    style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                    Domínio Oficial
                  </label>
                  <input
                    type="text"
                    value={editProjDomain}
                    onChange={(e) => setEditProjDomain(e.target.value)}
                    placeholder="Ex: cliente.com.br"
                    style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem" }}>
                    Descrição do Projeto
                  </label>
                  <textarea
                    rows={3}
                    value={editProjDesc}
                    onChange={(e) => setEditProjDesc(e.target.value)}
                    placeholder="Escopo e detalhes do projeto..."
                    style={{ width: "100%", padding: "1.2rem 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--st-medium)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", outline: "none", resize: "vertical" }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "1.5rem", marginTop: "1rem" }}>
                  <button
                    type="button"
                    onClick={() => setEditingProject(null)}
                    style={{ padding: "1rem 2rem", background: "none", border: "none", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", color: "var(--t-medium)", cursor: "pointer" }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="btn btn-default-icon btn-default-accent"
                    style={{ height: "4.6rem", padding: "0.4rem 0.4rem 0.4rem 1.8rem", fontSize: "1.3rem" }}
                  >
                    <span className="btn-caption">{isPending ? "Salvando..." : "Salvar Alterações"}</span>
                    <i className="btn-icon" style={{ width: "3.4rem", height: "3.4rem" }}>✓</i>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ADIAR INÍCIO DO PROJETO / CONTRATO */}
        {shiftingProject && (
          <div style={{ position: "fixed", inset: 0, zIndex: 10000, backgroundColor: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
            <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid var(--st-medium)", maxWidth: "480px", width: "100%", padding: "3.5rem", borderRadius: "0.4rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "2rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: 0 }}>
                  Adiar Início do Projeto
                </h3>
                <button
                  type="button"
                  onClick={() => setShiftingProject(null)}
                  style={{ background: "none", border: "none", color: "var(--t-muted)", fontSize: "2rem", cursor: "pointer" }}
                >
                  ✕
                </button>
              </div>
              <p style={{ fontSize: "1.3rem", color: "var(--t-medium)", lineHeight: 1.5, margin: "0 0 2rem 0" }}>
                Desloque o início da sustentação e de todas as parcelas agendadas do projeto{" "}
                <strong style={{ color: "var(--t-bright)" }}>{shiftingProject.name}</strong> mantendo o dia de vencimento fixo (dia {billingDay}).
              </p>

              <form onSubmit={handleConfirmShiftProject} className="form" style={{ display: "flex", flexDirection: "column", gap: "1.8rem" }}>
                <div>
                  <label style={{ display: "block", fontFamily: "var(--_font-accent)", fontSize: "1.1rem", textTransform: "uppercase", color: "var(--t-medium)", marginBottom: "0.6rem", fontWeight: 700 }}>
                    Novo Mês Inicial *
                  </label>
                  <input
                    type="month"
                    required
                    value={shiftTargetMonth}
                    onChange={(e) => setShiftTargetMonth(e.target.value)}
                    style={{ width: "100%", height: "4.5rem", padding: "0 1.5rem", backgroundColor: "var(--base)", border: "1px solid var(--accent)", color: "var(--t-bright)", fontFamily: "var(--_font-accent)", fontSize: "1.4rem", outline: "none" }}
                  />
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "1.5rem", marginTop: "1rem" }}>
                  <button
                    type="button"
                    onClick={() => setShiftingProject(null)}
                    style={{ padding: "1rem 2rem", background: "none", border: "none", fontFamily: "var(--_font-accent)", fontSize: "1.3rem", color: "var(--t-medium)", cursor: "pointer" }}
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="btn btn-default-icon btn-default-accent"
                    style={{ height: "4.6rem", padding: "0.4rem 0.4rem 0.4rem 1.8rem", fontSize: "1.3rem" }}
                  >
                    <span className="btn-caption">{isPending ? "Deslocando..." : "Confirmar Deslocamento"}</span>
                    <i className="btn-icon" style={{ width: "3.4rem", height: "3.4rem" }}>✓</i>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: CONFIRMAR ENCERRAMENTO DE CONTRATO DE SUSTENTAÇÃO */}
        {endingContract && (
          <div style={{ position: "fixed", inset: 0, zIndex: 10000, backgroundColor: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
            <div style={{ backgroundColor: "var(--base-tint)", border: "1px solid #ef4444", maxWidth: "480px", width: "100%", padding: "3.5rem", borderRadius: "0.4rem" }}>
              <h3 style={{ fontSize: "2rem", fontFamily: "var(--_font-default)", fontWeight: 700, color: "var(--t-bright)", margin: "0 0 1rem 0" }}>
                Encerrar Contrato de Sustentação
              </h3>
              <p style={{ fontSize: "1.3rem", color: "var(--t-medium)", lineHeight: 1.6, margin: "0 0 2.5rem 0" }}>
                Tem certeza que deseja encerrar o contrato de sustentação do projeto{" "}
                <strong style={{ color: "var(--t-bright)" }}>{endingContract.projectName}</strong>? O status será alterado para{" "}
                <strong>CANCELLED / ENCERRADO</strong> e a data de término (<code style={{ fontFamily: "var(--_font-accent)" }}>endDate</code>) será registrada imediatamente.
              </p>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "1.2rem" }}>
                <button
                  type="button"
                  onClick={() => setEndingContract(null)}
                  style={{
                    padding: "0 2rem",
                    height: "4.4rem",
                    background: "none",
                    border: "1px solid var(--st-medium)",
                    color: "var(--t-medium)",
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.3rem",
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleUpdateContractStatus(endingContract.id, "CANCELLED")}
                  style={{
                    padding: "0 2.2rem",
                    height: "4.4rem",
                    backgroundColor: "#ef4444",
                    border: "1px solid #ef4444",
                    color: "#ffffff",
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.3rem",
                    fontWeight: 700,
                    borderRadius: "0.2rem",
                    cursor: "pointer",
                  }}
                >
                  {isPending ? "Encerrando..." : "Confirmar Encerramento"}
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </main>
  );
}