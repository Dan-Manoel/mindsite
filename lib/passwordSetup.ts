import crypto from "crypto";

export const PASSWORD_SETUP_TTL_HOURS = 72;
export const PASSWORD_SETUP_TTL_MS = PASSWORD_SETUP_TTL_HOURS * 60 * 60 * 1000;

/**
 * Gera o hash SHA-256 de um token de definição de senha.
 * Apenas o hash é persistido no banco; o token cru trafega exclusivamente na URL do e-mail.
 */
export function hashPasswordSetupToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Gera um par { rawToken, tokenHash, expiresAt } criptograficamente seguro válido por 72 horas.
 */
export function createPasswordSetupToken(): {
  rawToken: string;
  tokenHash: string;
  expiresAt: Date;
} {
  const rawToken = crypto.randomBytes(32).toString("hex");
  return {
    rawToken,
    tokenHash: hashPasswordSetupToken(rawToken),
    expiresAt: new Date(Date.now() + PASSWORD_SETUP_TTL_MS),
  };
}

/**
 * Gera uma senha aleatória longa descartável para provisionamento inicial no Supabase Auth,
 * impedindo login antes de o cliente definir sua própria senha via link único.
 */
export function generateDisposablePassword(): string {
  return `${crypto.randomBytes(32).toString("base64url")}!A9z`;
}
