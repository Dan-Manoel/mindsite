import { getAppBaseUrl } from "@/lib/utils";

export interface CreateCheckoutLinkParams {
  orderNsu: string;
  amountInCents?: number;
  items: Array<{
    description: string;
    price?: number; // Em centavos
    amount?: number; // Em reais
    quantity?: number;
  }>;
  customer?: {
    name: string;
    email: string;
    phone?: string;
  };
  redirectUrl?: string;
  webhookUrl?: string;
}

export interface VerifyInfinitePayPaymentParams {
  orderNsu?: string;
  transactionNsu?: string;
  slug?: string;
}

export interface VerifyInfinitePayPaymentResult {
  verified: boolean;
  paid: boolean;
  amount?: number;
  paidAmount?: number;
  captureMethod?: string;
  receiptUrl?: string;
}

export async function createInfinitePayCheckoutLink(params: CreateCheckoutLinkParams) {
  const apiKey = process.env.INFINITEPAY_API_KEY;
  const handle = (process.env.INFINITEPAY_HANDLE || "mindsite").replace(/^\$/, "").trim();

  // Garante domínio canônico de produção (https://www.mindsite.com.br) para callbacks externos
  const baseUrl = getAppBaseUrl();

  const redirectUrl =
    params.redirectUrl ||
    `${baseUrl}/portal/dashboard?payment=success&order_nsu=${encodeURIComponent(params.orderNsu)}`;
  const webhookUrl = params.webhookUrl || `${baseUrl}/api/webhooks/infinitepay`;

  const formattedItems = params.items.map((item) => ({
    quantity: item.quantity || 1,
    price:
      typeof item.price === "number"
        ? Math.round(Number(item.price))
        : Math.round(Number(item.amount || 0) * 100),
    description: item.description.trim(),
  }));

  const payload: Record<string, unknown> = {
    handle,
    order_nsu: params.orderNsu,
    items: formattedItems,
    redirect_url: redirectUrl,
    webhook_url: webhookUrl,
  };

  if (params.customer) {
    payload.customer = {
      name: params.customer.name,
      email: params.customer.email,
      phone_number: params.customer.phone || undefined,
    };
  }

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (apiKey) {
      headers["X-Api-Key"] = apiKey;
    }

    const res = await fetch("https://api.checkout.infinitepay.io/links", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errBody = await res.text();
      throw new Error(`Falha InfinitePay (${res.status}): ${errBody}`);
    }

    const data = await res.json();
    return {
      success: true,
      url: data.url || data.payment_url,
      slug: data.slug || data.invoice_slug,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("[InfinitePay Link Gen Error]:", message);
    return {
      success: false,
      error: message,
    };
  }
}

/**
 * Consulta o endpoint oficial de verificação de pagamento da InfinitePay
 * (POST https://api.infinitepay.io/invoices/public/checkout/payment_check)
 */
export async function verifyInfinitePayPayment(
  params: VerifyInfinitePayPaymentParams
): Promise<VerifyInfinitePayPaymentResult> {
  const handle = (process.env.INFINITEPAY_HANDLE || "mindsite").replace(/^\$/, "").trim();
  const apiKey = process.env.INFINITEPAY_API_KEY;

  if (!params.orderNsu && !params.transactionNsu && !params.slug) {
    return { verified: false, paid: false };
  }

  const payload: Record<string, unknown> = {
    handle,
    ...(params.orderNsu ? { order_nsu: params.orderNsu } : {}),
    ...(params.transactionNsu ? { transaction_nsu: params.transactionNsu } : {}),
    ...(params.slug ? { slug: params.slug } : {}),
  };

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };

    if (apiKey) {
      headers["X-Api-Key"] = apiKey;
    }

    const res = await fetch(
      "https://api.infinitepay.io/invoices/public/checkout/payment_check",
      {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        cache: "no-store",
      }
    );

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.warn(`[InfinitePay Payment Check] HTTP ${res.status}: ${errBody}`);
      return { verified: false, paid: false };
    }

    const data = (await res.json()) as Record<string, unknown>;
    const nested =
      data.data && typeof data.data === "object"
        ? (data.data as Record<string, unknown>)
        : {};

    const rawStatus = String(data.status ?? nested.status ?? "").toLowerCase();
    const paid =
      data.paid === true ||
      nested.paid === true ||
      rawStatus === "paid" ||
      rawStatus === "approved" ||
      rawStatus === "captured" ||
      (data.success === true && data.paid !== false && rawStatus !== "pending" && rawStatus !== "failed");

    const amount =
      typeof data.amount === "number"
        ? data.amount
        : typeof nested.amount === "number"
        ? nested.amount
        : undefined;

    const paidAmount =
      typeof data.paid_amount === "number"
        ? data.paid_amount
        : typeof nested.paid_amount === "number"
        ? nested.paid_amount
        : amount;

    const captureMethod =
      typeof data.capture_method === "string"
        ? data.capture_method
        : typeof nested.capture_method === "string"
        ? nested.capture_method
        : typeof data.payment_method === "string"
        ? data.payment_method
        : typeof nested.payment_method === "string"
        ? nested.payment_method
        : undefined;

    const receiptUrl =
      typeof data.receipt_url === "string"
        ? data.receipt_url
        : typeof nested.receipt_url === "string"
        ? nested.receipt_url
        : undefined;

    return {
      verified: true,
      paid,
      amount,
      paidAmount,
      captureMethod,
      receiptUrl,
    };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("[InfinitePay Payment Check Error]:", message);
    return { verified: false, paid: false };
  }
}
