import { prisma } from "@/lib/prisma";

const DEFAULT_ASAAS_API_URL = "https://api.asaas.com/v3";

export type AsaasBillingType = "BOLETO" | "UNDEFINED";

export interface AsaasCustomerInput {
  id: string;
  email: string;
  fullName?: string | null;
  companyName?: string | null;
  document?: string | null;
  phone?: string | null;
  asaasCustomerId?: string | null;
}

export interface CreateAsaasPaymentParams {
  customer: string;
  billingType: AsaasBillingType;
  value: number;
  dueDate: Date | string;
  description: string;
  externalReference: string;
}

export interface CreateAsaasPaymentResult {
  asaasPaymentId: string;
  invoiceUrl: string | null;
  bankSlipUrl: string | null;
  pixQrCode: string | null;
  pixCopyPaste: string | null;
  boletoBarcode: string | null;
  status: string;
}

export interface AsaasPaymentStatusResult {
  id: string;
  status: string;
  billingType?: string;
  value?: number;
  invoiceUrl?: string | null;
  bankSlipUrl?: string | null;
  transactionReceiptUrl?: string | null;
  paymentDate?: string | null;
  confirmedDate?: string | null;
  externalReference?: string | null;
}

function getAsaasBaseUrl(): string {
  return (process.env.ASAAS_API_URL || DEFAULT_ASAAS_API_URL)
    .trim()
    .replace(/\/+$/, "");
}

/**
 * Valida presença e integridade da chave ASAAS_API_KEY.
 * Chaves Asaas sempre iniciam com "$". Nunca loga o valor real da chave.
 */
export function getAsaasApiKey(): string {
  const apiKey = process.env.ASAAS_API_KEY?.trim();

  if (!apiKey) {
    throw new Error(
      "ASAAS_API_KEY não configurada no ambiente. Defina a variável no .env.local e no painel da Vercel."
    );
  }

  if (!apiKey.startsWith("$")) {
    throw new Error(
      "ASAAS_API_KEY inválida: a chave oficial do Asaas deve iniciar com '$'. Em arquivos .env / .env.local, certifique-se de escapar o cifrão como '\\$' ou envolvê-lo em aspas simples para evitar expansão de variável."
    );
  }

  return apiKey;
}

/**
 * Formata uma data para YYYY-MM-DD estritamente no fuso de Brasília (America/Sao_Paulo).
 */
export function formatAsaasDueDate(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  }

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Executa requisição autenticada contra a Asaas API v3.
 */
async function asaasFetch<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const apiKey = getAsaasApiKey();
  const baseUrl = getAsaasBaseUrl();
  const url = `${baseUrl}${path.startsWith("/") ? path : `/${path}`}`;

  const headers = new Headers(init.headers);
  headers.set("access_token", apiKey);
  headers.set("Content-Type", "application/json");
  headers.set("Accept", "application/json");

  const res = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let errorDetail = `HTTP ${res.status}`;
    try {
      const errJson = (await res.json()) as {
        errors?: Array<{ description?: string; code?: string }>;
        message?: string;
      };
      if (Array.isArray(errJson.errors) && errJson.errors.length > 0) {
        errorDetail = errJson.errors
          .map((e) => e.description || e.code)
          .filter(Boolean)
          .join("; ");
      } else if (errJson.message) {
        errorDetail = errJson.message;
      }
    } catch {
      const txt = await res.text().catch(() => "");
      if (txt) errorDetail = `${errorDetail}: ${txt.slice(0, 300)}`;
    }
    throw new Error(`Erro na API do Asaas (${res.status}): ${errorDetail}`);
  }

  if (res.status === 204) {
    return {} as T;
  }

  return (await res.json()) as T;
}

/**
 * Garante que o usuário possua um customer cadastrado no Asaas,
 * evitando duplicidade por CPF/CNPJ ou e-mail e persistindo asaasCustomerId no Prisma.
 */
export async function ensureAsaasCustomer(
  user: AsaasCustomerInput
): Promise<string> {
  if (user.asaasCustomerId) {
    return user.asaasCustomerId;
  }

  const cleanCpfCnpj = (user.document || "").replace(/\D/g, "");
  if (cleanCpfCnpj.length !== 11 && cleanCpfCnpj.length !== 14) {
    throw new Error(
      "CPF/CNPJ obrigatório: cadastre um CPF (11 dígitos) ou CNPJ (14 dígitos) válido para este cliente antes de emitir cobranças no Asaas."
    );
  }

  // 1. Busca por CPF/CNPJ para evitar duplicidade no Asaas
  const byDoc = await asaasFetch<{ data?: Array<{ id: string }> }>(
    `/customers?cpfCnpj=${encodeURIComponent(cleanCpfCnpj)}&limit=1`,
    { method: "GET" }
  );

  let asaasCustomerId = byDoc.data?.[0]?.id || null;

  // 2. Fallback por e-mail
  if (!asaasCustomerId && user.email) {
    const byEmail = await asaasFetch<{ data?: Array<{ id: string }> }>(
      `/customers?email=${encodeURIComponent(user.email)}&limit=1`,
      { method: "GET" }
    );
    asaasCustomerId = byEmail.data?.[0]?.id || null;
  }

  // 3. Cria novo cliente no Asaas caso não exista
  if (!asaasCustomerId) {
    const cleanPhone = (user.phone || "").replace(/\D/g, "");
    const normalizedPhone =
      cleanPhone.startsWith("55") && cleanPhone.length >= 12
        ? cleanPhone.slice(2)
        : cleanPhone;

    const created = await asaasFetch<{ id: string }>("/customers", {
      method: "POST",
      body: JSON.stringify({
        name: user.fullName || user.companyName || user.email,
        email: user.email,
        cpfCnpj: cleanCpfCnpj,
        ...(normalizedPhone.length >= 10
          ? { mobilePhone: normalizedPhone }
          : {}),
        externalReference: user.id,
        notificationDisabled: false,
      }),
    });

    if (!created.id) {
      throw new Error("Asaas não retornou o identificador do cliente criado.");
    }
    asaasCustomerId = created.id;
  }

  // 4. Persiste asaasCustomerId no registro User do Prisma
  await prisma.user.update({
    where: { id: user.id },
    data: { asaasCustomerId },
  });

  return asaasCustomerId;
}

/**
 * Cria uma cobrança no Asaas (POST /payments) e busca em paralelo o QR Code Pix
 * e (quando BOLETO) a linha digitável (identificationField).
 */
export async function createAsaasPayment(
  params: CreateAsaasPaymentParams
): Promise<CreateAsaasPaymentResult> {
  const formattedDueDate = formatAsaasDueDate(params.dueDate);
  const todayBrasilia = formatAsaasDueDate(new Date());
  // Asaas exige dueDate >= data atual em Brasília para novas cobranças
  const safeDueDate =
    formattedDueDate < todayBrasilia ? todayBrasilia : formattedDueDate;

  const roundedValue = Math.round(Number(params.value) * 100) / 100;
  if (!Number.isFinite(roundedValue) || roundedValue <= 0) {
    throw new Error("O valor da cobrança no Asaas deve ser maior que zero.");
  }

  const payment = await asaasFetch<{
    id: string;
    invoiceUrl?: string | null;
    bankSlipUrl?: string | null;
    status?: string;
  }>("/payments", {
    method: "POST",
    body: JSON.stringify({
      customer: params.customer,
      billingType: params.billingType,
      value: roundedValue,
      dueDate: safeDueDate,
      description: params.description.slice(0, 500),
      externalReference: params.externalReference,
    }),
  });

  if (!payment.id) {
    throw new Error("Asaas não retornou o ID da cobrança gerada.");
  }

  // Busca em paralelo QR Code Pix e linha digitável do boleto (com fallback seguro)
  const [pixResult, boletoResult] = await Promise.all([
    asaasFetch<{ encodedImage?: string; payload?: string }>(
      `/payments/${encodeURIComponent(payment.id)}/pixQrCode`,
      { method: "GET" }
    ).catch((err) => {
      console.warn(
        `[Asaas] QR Code Pix indisponível para cobrança ${payment.id}:`,
        err instanceof Error ? err.message : String(err)
      );
      return null;
    }),
    params.billingType === "BOLETO"
      ? asaasFetch<{ identificationField?: string }>(
          `/payments/${encodeURIComponent(payment.id)}/identificationField`,
          { method: "GET" }
        ).catch((err) => {
          console.warn(
            `[Asaas] Linha digitável indisponível para boleto ${payment.id}:`,
            err instanceof Error ? err.message : String(err)
          );
          return null;
        })
      : Promise.resolve(null),
  ]);

  return {
    asaasPaymentId: payment.id,
    invoiceUrl: payment.invoiceUrl || null,
    bankSlipUrl: payment.bankSlipUrl || null,
    pixQrCode: pixResult?.encodedImage || null,
    pixCopyPaste: pixResult?.payload || null,
    boletoBarcode: boletoResult?.identificationField || null,
    status: payment.status || "PENDING",
  };
}

/**
 * Consulta o status atualizado de uma cobrança no Asaas (GET /payments/{id}).
 */
export async function getAsaasPaymentStatus(
  asaasPaymentId: string
): Promise<AsaasPaymentStatusResult | null> {
  if (!asaasPaymentId) return null;

  try {
    return await asaasFetch<AsaasPaymentStatusResult>(
      `/payments/${encodeURIComponent(asaasPaymentId)}`,
      { method: "GET" }
    );
  } catch (err) {
    console.warn(
      `[Asaas] Falha ao consultar status da cobrança ${asaasPaymentId}:`,
      err instanceof Error ? err.message : String(err)
    );
    return null;
  }
}

/**
 * Remove/cancela uma cobrança aberta no Asaas (DELETE /payments/{id}).
 * Ignora de forma segura caso a cobrança já tenha sido excluída.
 */
export async function deleteAsaasPayment(
  asaasPaymentId: string
): Promise<{ deleted: boolean; error?: string }> {
  if (!asaasPaymentId) return { deleted: false };

  try {
    await asaasFetch<{ deleted?: boolean }>(
      `/payments/${encodeURIComponent(asaasPaymentId)}`,
      { method: "DELETE" }
    );
    return { deleted: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("(404)")) {
      return { deleted: true };
    }
    console.warn(
      `[Asaas] Aviso ao cancelar cobrança ${asaasPaymentId} no Asaas:`,
      message
    );
    return { deleted: false, error: message };
  }
}
