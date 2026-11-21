import { Resend, type CreateEmailOptions } from "resend";

const apiKey = process.env.RESEND_API_KEY;

if (!apiKey && process.env.NODE_ENV !== "production") {
  console.warn(
    "[Mindsite] AVISO: RESEND_API_KEY não configurada no ambiente. Verifique o arquivo .env.local",
  );
}

export const resend = new Resend(apiKey || "");

/**
 * Wrapper seguro para envio de e-mails transacionais via Resend.
 * Inspeciona sempre { data, error } retornado pela SDK e lança Error se houver falha,
 * impedindo que erros de domínio/SPF/DKIM passem silenciosamente sem cair no catch.
 */
export async function sendTransactionalEmail(payload: CreateEmailOptions) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY não configurada no ambiente.");
  }

  const { data, error } = await resend.emails.send(payload);

  if (error) {
    throw new Error(error.message || "Falha ao enviar e-mail transacional via Resend.");
  }

  return data;
}
