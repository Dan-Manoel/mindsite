import { prisma } from "@/lib/prisma";

const DEFAULT_ASAAS_API_URL = "https://api.asaas.com/v3";
const ASAAS_USER_AGENT = "MindSite-Portal/1.0";

export type AsaasBillingType = "BOLETO" | "UNDEFINED";

export interface AsaasCustomerInput {
  id: string;
  email: string;
  fullName?: string | null;
  companyName?: string | null;
  document?: string | null;
  phone?: string | null;
  postalCode?: string | null;
  addressNumber?: string | null;
  asaasCustomerId?: string | null;
}

export interface CreateAsaasPaymentParams {
  customer: string;
  billingType?: AsaasBillingType;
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

export interface AsaasPaymentBillingDetails {
  bankSlipUrl: string | null;
  pixQrCode: string | null;
  pixCopyPaste: string | null;
  boletoBarcode: string | null;
}

export interface PayAsaasWithCreditCardParams {
  asaasPaymentId: string;
  creditCard: {
    holderName: string;
    number: string;
    expiryMonth: string;
    expiryYear: string;
    ccv: string;
  };
  creditCardHolderInfo: {
    name: string;
    email: string;
    cpfCnpj: string;
    postalCode: string;
    addressNumber: string;
    phone?: string | null;
  };
  remoteIp?: string | null;
}

export interface PayAsaasWithCreditCardResult {
  status: string;
  transactionReceiptUrl: string | null;
  creditCardBrand: string | null;
  creditCardNumber: string | null;
}

class AsaasApiError extends Error {
  status: number;
  endpoint: string;
  rawDetail: string;

  constructor(message: string, status: number, endpoint: string, rawDetail: string) {
    super(message);
    this.name = "AsaasApiError";
    this.status = status;
    this.endpoint = endpoint;
    this.rawDetail = rawDetail;
  }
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
 * Normaliza telefone brasileiro para 10 ou 11 dígitos numéricos (sem DDI 55).
 * Retorna undefined caso não possua exatamente 10 ou 11 dígitos.
 */
function normalizeBrazilianPhone(phone?: string | null): string | undefined {
  const cleanPhone = (phone || "").replace(/\D/g, "");
  const withoutCountry =
    cleanPhone.startsWith("55") && cleanPhone.length >= 12
      ? cleanPhone.slice(2)
      : cleanPhone;

  if (withoutCountry.length === 10 || withoutCountry.length === 11) {
    return withoutCountry;
  }

  return undefined;
}

/**
 * Executa requisição autenticada contra a Asaas API v3 com User-Agent obrigatório
 * e telemetria segura (sem tokens ou dados sensíveis de cartão).
 */
async function asaasFetch<T>(
  path: string,
  init: RequestInit = {},
  stageLabel = "comunicação com o Asaas"
): Promise<T> {
  const apiKey = getAsaasApiKey();
  const baseUrl = getAsaasBaseUrl();
  const endpoint = path.startsWith("/") ? path : `/${path}`;
  const url = `${baseUrl}${endpoint}`;

  const headers = new Headers(init.headers);
  headers.set("access_token", apiKey);
  headers.set("Content-Type", "application/json");
  headers.set("Accept", "application/json");
  headers.set("User-Agent", ASAAS_USER_AGENT);

  const res = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let errorDetail = `HTTP ${res.status}`;
    let responseBody: unknown = null;
    const rawText = await res.text().catch(() => "");

    if (rawText) {
      try {
        const parsed = JSON.parse(rawText) as {
          errors?: Array<{ description?: string; code?: string }>;
          message?: string;
        };
        responseBody = parsed;
        if (Array.isArray(parsed.errors) && parsed.errors.length > 0) {
          errorDetail = parsed.errors
            .map((e) => e.description || e.code)
            .filter(Boolean)
            .join("; ");
        } else if (parsed.message) {
          errorDetail = parsed.message;
        }
      } catch {
        responseBody = rawText.slice(0, 500);
        errorDetail = `${errorDetail}: ${rawText.slice(0, 300)}`;
      }
    }

    console.error("[Asaas API Error]", {
      endpoint,
      status: res.status,
      responseBody,
    });

    throw new AsaasApiError(
      `Falha na etapa de ${stageLabel} (${res.status}): ${errorDetail}`,
      res.status,
      endpoint,
      errorDetail
    );
  }

  if (res.status === 204) {
    return {} as T;
  }

  return (await res.json()) as T;
}

/**
 * Desativa notificações automáticas do Asaas para um cliente já existente
 * de forma não bloqueante (MindSite controla 100% da comunicação transacional).
 */
async function disableAsaasCustomerNotifications(
  asaasCustomerId: string
): Promise<void> {
  try {
    await asaasFetch<{ id?: string }>(
      `/customers/${encodeURIComponent(asaasCustomerId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ notificationDisabled: true }),
      },
      "desativação de notificações do cliente"
    );
  } catch (err) {
    console.warn(
      `[Asaas] Aviso ao desativar notificações do cliente ${asaasCustomerId}:`,
      err instanceof Error ? err.message : String(err)
    );
  }
}

/**
 * Garante que o usuário possua um customer cadastrado no Asaas com notificações
 * externas desativadas, evitando duplicidade por CPF/CNPJ ou e-mail e persistindo
 * asaasCustomerId no Prisma.
 */
export async function ensureAsaasCustomer(
  user: AsaasCustomerInput
): Promise<string> {
  if (user.asaasCustomerId) {
    await disableAsaasCustomerNotifications(user.asaasCustomerId);
    return user.asaasCustomerId;
  }

  const cleanCpfCnpj = (user.document || "").replace(/\D/g, "");
  if (cleanCpfCnpj.length !== 11 && cleanCpfCnpj.length !== 14) {
    throw new Error(
      "CPF/CNPJ obrigatório: cadastre um CPF (11 dígitos) ou CNPJ (14 dígitos) válido para este cliente antes de emitir cobranças."
    );
  }

  // 1. Busca por CPF/CNPJ para evitar duplicidade no Asaas
  const byDoc = await asaasFetch<{ data?: Array<{ id: string }> }>(
    `/customers?cpfCnpj=${encodeURIComponent(cleanCpfCnpj)}&limit=1`,
    { method: "GET" },
    "consulta de cliente por CPF/CNPJ"
  );

  let asaasCustomerId = byDoc.data?.[0]?.id || null;

  // 2. Fallback por e-mail
  if (!asaasCustomerId && user.email) {
    const byEmail = await asaasFetch<{ data?: Array<{ id: string }> }>(
      `/customers?email=${encodeURIComponent(user.email)}&limit=1`,
      { method: "GET" },
      "consulta de cliente por e-mail"
    );
    asaasCustomerId = byEmail.data?.[0]?.id || null;
  }

  // 3. Se já existir no Asaas, desativa notificações de forma não bloqueante; senão cria novo cliente
  if (asaasCustomerId) {
    await disableAsaasCustomerNotifications(asaasCustomerId);
  } else {
    const validPhone = normalizeBrazilianPhone(user.phone);
    const cleanPostalCode = (user.postalCode || "").replace(/\D/g, "");
    const cleanAddressNumber = (user.addressNumber || "").trim();

    const created = await asaasFetch<{ id: string }>(
      "/customers",
      {
        method: "POST",
        body: JSON.stringify({
          name: (user.fullName || user.companyName || user.email).trim(),
          email: user.email.trim(),
          cpfCnpj: cleanCpfCnpj,
          ...(validPhone ? { mobilePhone: validPhone } : {}),
          ...(cleanPostalCode.length === 8 ? { postalCode: cleanPostalCode } : {}),
          ...(cleanAddressNumber ? { addressNumber: cleanAddressNumber } : {}),
          externalReference: user.id,
          notificationDisabled: true,
        }),
      },
      "cadastro de cliente no gateway"
    );

    if (!created.id) {
      throw new Error("O gateway não retornou o identificador do cliente criado.");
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
 * Busca dados auxiliares de cobrança (QR Code Pix, linha digitável e PDF do boleto)
 * de forma isolada e não bloqueante.
 */
export async function fetchAsaasPaymentBillingDetails(
  asaasPaymentId: string,
  options?: { includePaymentLookup?: boolean }
): Promise<AsaasPaymentBillingDetails> {
  if (!asaasPaymentId) {
    return {
      bankSlipUrl: null,
      pixQrCode: null,
      pixCopyPaste: null,
      boletoBarcode: null,
    };
  }

  const encodedId = encodeURIComponent(asaasPaymentId);

  const [pixResult, boletoResult, paymentLookup] = await Promise.all([
    (async () => {
      try {
        return await asaasFetch<{ encodedImage?: string; payload?: string }>(
          `/payments/${encodedId}/pixQrCode`,
          { method: "GET" },
          "consulta de QR Code Pix"
        );
      } catch (err) {
        console.warn(
          `[Asaas] QR Code Pix indisponível para cobrança ${asaasPaymentId}:`,
          err instanceof Error ? err.message : String(err)
        );
        return null;
      }
    })(),
    (async () => {
      try {
        return await asaasFetch<{ identificationField?: string }>(
          `/payments/${encodedId}/identificationField`,
          { method: "GET" },
          "consulta de linha digitável do boleto"
        );
      } catch (err) {
        console.warn(
          `[Asaas] Linha digitável indisponível para boleto ${asaasPaymentId}:`,
          err instanceof Error ? err.message : String(err)
        );
        return null;
      }
    })(),
    options?.includePaymentLookup
      ? (async () => {
          try {
            return await asaasFetch<AsaasPaymentStatusResult>(
              `/payments/${encodedId}`,
              { method: "GET" },
              "consulta de metadados da cobrança"
            );
          } catch (err) {
            console.warn(
              `[Asaas] Falha ao buscar metadados da cobrança ${asaasPaymentId}:`,
              err instanceof Error ? err.message : String(err)
            );
            return null;
          }
        })()
      : Promise.resolve(null),
  ]);

  return {
    bankSlipUrl: paymentLookup?.bankSlipUrl || null,
    pixQrCode: pixResult?.encodedImage || null,
    pixCopyPaste: pixResult?.payload || null,
    boletoBarcode: boletoResult?.identificationField || null,
  };
}

/**
 * Cria uma cobrança única no Asaas (POST /payments) padronizada em billingType: "BOLETO"
 * (cobrindo DDA + Boleto PDF + QR Code Pix + suporte a liquidação por cartão via payWithCreditCard).
 */
export async function createAsaasPayment(
  params: CreateAsaasPaymentParams
): Promise<CreateAsaasPaymentResult> {
  const effectiveBillingType: AsaasBillingType = params.billingType || "BOLETO";
  const formattedDueDate = formatAsaasDueDate(params.dueDate);
  const todayBrasilia = formatAsaasDueDate(new Date());
  const safeDueDate =
    formattedDueDate < todayBrasilia ? todayBrasilia : formattedDueDate;

  const roundedValue = Number(Number(params.value).toFixed(2));
  if (!Number.isFinite(roundedValue) || roundedValue < 5) {
    throw new Error("O valor mínimo para cobrança é de R$ 5,00.");
  }

  const cleanDescription =
    (params.description || `Fatura ${params.externalReference}`)
      .trim()
      .slice(0, 250) || "Fatura MindSite";

  const payment = await asaasFetch<{
    id: string;
    invoiceUrl?: string | null;
    bankSlipUrl?: string | null;
    status?: string;
  }>(
    "/payments",
    {
      method: "POST",
      body: JSON.stringify({
        customer: params.customer,
        billingType: effectiveBillingType,
        value: roundedValue,
        dueDate: safeDueDate,
        description: cleanDescription,
        externalReference: params.externalReference,
      }),
    },
    "emissão de cobrança"
  );

  if (!payment.id) {
    throw new Error("O gateway não retornou o identificador da cobrança gerada.");
  }

  const billingDetails = await fetchAsaasPaymentBillingDetails(payment.id);

  return {
    asaasPaymentId: payment.id,
    invoiceUrl: payment.invoiceUrl || null,
    bankSlipUrl: payment.bankSlipUrl || billingDetails.bankSlipUrl || null,
    pixQrCode: billingDetails.pixQrCode,
    pixCopyPaste: billingDetails.pixCopyPaste,
    boletoBarcode: billingDetails.boletoBarcode,
    status: payment.status || "PENDING",
  };
}

/**
 * Processa pagamento com Cartão de Crédito sobre uma cobrança existente no Asaas
 * (POST /payments/{id}/payWithCreditCard), evitando duplicação de cobranças.
 * Nunca loga número de cartão, validade ou CVV.
 */
export async function payAsaasPaymentWithCreditCard(
  params: PayAsaasWithCreditCardParams
): Promise<PayAsaasWithCreditCardResult> {
  const cleanCardNumber = params.creditCard.number.replace(/\D/g, "");
  const cleanMonth = params.creditCard.expiryMonth.replace(/\D/g, "").padStart(2, "0");
  const rawYear = params.creditCard.expiryYear.replace(/\D/g, "");
  const cleanYear = rawYear.length === 2 ? `20${rawYear}` : rawYear;
  const cleanCcv = params.creditCard.ccv.replace(/\D/g, "");
  const cleanCpfCnpj = params.creditCardHolderInfo.cpfCnpj.replace(/\D/g, "");
  const cleanPostalCode = params.creditCardHolderInfo.postalCode.replace(/\D/g, "");
  const cleanAddressNumber = params.creditCardHolderInfo.addressNumber.trim();
  const cleanPhone = normalizeBrazilianPhone(params.creditCardHolderInfo.phone);

  if (cleanCardNumber.length < 13 || cleanCardNumber.length > 19) {
    throw new Error("Número do cartão inválido. Verifique os dígitos informados.");
  }
  if (cleanMonth.length !== 2 || Number(cleanMonth) < 1 || Number(cleanMonth) > 12) {
    throw new Error("Mês de validade do cartão inválido.");
  }
  if (cleanYear.length !== 4) {
    throw new Error("Ano de validade do cartão inválido.");
  }
  if (cleanCcv.length < 3 || cleanCcv.length > 4) {
    throw new Error("Código de segurança (CVV) inválido.");
  }
  if (cleanCpfCnpj.length !== 11 && cleanCpfCnpj.length !== 14) {
    throw new Error("CPF ou CNPJ do titular não encontrado ou inválido no cadastro.");
  }
  if (cleanPostalCode.length !== 8) {
    throw new Error("Informe um CEP válido com 8 dígitos.");
  }
  if (!cleanAddressNumber) {
    throw new Error("Informe o número do endereço de cobrança.");
  }

  try {
    const response = await asaasFetch<{
      id?: string;
      status?: string;
      transactionReceiptUrl?: string | null;
      creditCard?: {
        creditCardBrand?: string | null;
        creditCardNumber?: string | null;
      } | null;
    }>(
      `/payments/${encodeURIComponent(params.asaasPaymentId)}/payWithCreditCard`,
      {
        method: "POST",
        body: JSON.stringify({
          creditCard: {
            holderName: params.creditCard.holderName.trim(),
            number: cleanCardNumber,
            expiryMonth: cleanMonth,
            expiryYear: cleanYear,
            ccv: cleanCcv,
          },
          creditCardHolderInfo: {
            name: params.creditCardHolderInfo.name.trim(),
            email: params.creditCardHolderInfo.email.trim(),
            cpfCnpj: cleanCpfCnpj,
            postalCode: cleanPostalCode,
            addressNumber: cleanAddressNumber,
            ...(cleanPhone ? { phone: cleanPhone } : {}),
          },
          ...(params.remoteIp ? { remoteIp: params.remoteIp } : {}),
        }),
      },
      "pagamento com cartão de crédito"
    );

    return {
      status: (response.status || "PENDING").toUpperCase(),
      transactionReceiptUrl: response.transactionReceiptUrl || null,
      creditCardBrand: response.creditCard?.creditCardBrand || null,
      creditCardNumber: response.creditCard?.creditCardNumber || null,
    };
  } catch (err: unknown) {
    if (err instanceof AsaasApiError) {
      const lower = err.rawDetail.toLowerCase();
      if (lower.includes("cep") || lower.includes("postalcode")) {
        throw new Error("CEP inválido para o titular do cartão. Verifique e tente novamente.");
      }
      if (lower.includes("cpf") || lower.includes("cnpj")) {
        throw new Error("CPF/CNPJ do cadastro inválido para pagamento com cartão.");
      }
      throw new Error(
        "Pagamento recusado pela operadora do cartão. Verifique os dados ou tente via Pix."
      );
    }
    throw new Error(
      "Pagamento recusado pela operadora do cartão. Verifique os dados ou tente via Pix."
    );
  }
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
      { method: "GET" },
      "consulta de status da cobrança"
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
      { method: "DELETE" },
      "cancelamento da cobrança"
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
