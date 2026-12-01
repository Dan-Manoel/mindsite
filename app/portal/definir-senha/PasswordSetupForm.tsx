"use client";

import { useActionState, useState } from "react";
import { completePasswordSetupAction } from "@/app/actions/auth";

interface PasswordSetupFormProps {
  token: string;
  email: string;
  clientName?: string;
}

export default function PasswordSetupForm({
  token,
  email,
  clientName,
}: PasswordSetupFormProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  const [state, formAction, isPending] = useActionState(
    async (_prevState: { error?: string } | null, formData: FormData) => {
      const res = await completePasswordSetupAction(formData);
      return res || null;
    },
    null
  );

  const hasMinLength = password.length >= 8;
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const canSubmit = hasMinLength && passwordsMatch && !isPending;

  const errorMessage = clientError || state?.error || null;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    setClientError(null);
    if (password.length < 8) {
      e.preventDefault();
      setClientError("A nova senha deve conter no mínimo 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      e.preventDefault();
      setClientError("As senhas informadas não coincidem.");
    }
  };

  return (
    <div>
      {/* Header do Card */}
      <div style={{ marginBottom: "3.2rem" }}>
        <span
          style={{
            display: "inline-block",
            color: "var(--accent)",
            fontFamily: "var(--_font-accent)",
            letterSpacing: "0.15rem",
            textTransform: "uppercase",
            fontSize: "1.1rem",
            fontWeight: 700,
            marginBottom: "1.2rem",
          }}
        >
          Portal MindSite • Ativação Segura
        </span>
        <h1
          style={{
            fontFamily: "var(--_font-default)",
            fontSize: "clamp(2.5rem, 3.8vw, 3.6rem)",
            fontWeight: 700,
            color: "var(--t-bright)",
            lineHeight: 1.15,
            letterSpacing: "-0.04em",
            margin: 0,
          }}
        >
          Defina sua senha de acesso
        </h1>
        <p
          style={{
            fontFamily: "var(--_font-default)",
            fontSize: "1.5rem",
            color: "var(--t-medium)",
            marginTop: "1.2rem",
            lineHeight: 1.6,
            marginBottom: 0,
          }}
        >
          {clientName ? (
            <>
              Olá, <strong style={{ color: "var(--t-bright)" }}>{clientName}</strong>.
              Crie sua senha pessoal abaixo para concluir a ativação e entrar no
              seu painel.
            </>
          ) : (
            "Crie sua senha pessoal abaixo para concluir a ativação e entrar no seu Portal do Cliente."
          )}
        </p>
      </div>

      {/* Alerta de erro */}
      {errorMessage && (
        <div
          role="alert"
          style={{
            marginBottom: "2.6rem",
            padding: "1.4rem 1.8rem",
            backgroundColor: "rgba(239, 68, 68, 0.08)",
            border: "1px solid rgba(239, 68, 68, 0.35)",
            color: "#ef4444",
            fontFamily: "var(--_font-accent)",
            fontSize: "1.3rem",
            borderRadius: "0.2rem",
            display: "flex",
            alignItems: "center",
            gap: "1rem",
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 256 256"
            width="18"
            height="18"
            fill="currentColor"
            style={{ flexShrink: 0 }}
            aria-hidden="true"
          >
            <path d="M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm-8-80V80a8,8,0,0,1,16,0v56a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,172Z" />
          </svg>
          <span>{errorMessage}</span>
        </div>
      )}

      <form
        action={formAction}
        onSubmit={handleSubmit}
        className="form"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "2.4rem",
        }}
      >
        <input type="hidden" name="token" value={token} />

        {/* E-mail bloqueado para confirmação visual da conta */}
        <div>
          <label
            htmlFor="setup-email"
            style={{
              display: "block",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.2rem",
              textTransform: "uppercase",
              letterSpacing: "0.1rem",
              color: "var(--t-medium)",
              marginBottom: "0.8rem",
              fontWeight: 600,
            }}
          >
            Conta em Ativação (E-mail)
          </label>
          <input
            id="setup-email"
            type="email"
            value={email}
            readOnly
            disabled
            style={{
              width: "100%",
              backgroundColor: "var(--base)",
              border: "1px solid var(--st-medium)",
              padding: "1.3rem 1.6rem",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.5rem",
              color: "var(--t-medium)",
              opacity: 0.9,
              cursor: "not-allowed",
              borderRadius: "0.2rem",
            }}
          />
        </div>

        {/* Nova Senha */}
        <div>
          <label
            htmlFor="setup-password"
            style={{
              display: "block",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.2rem",
              textTransform: "uppercase",
              letterSpacing: "0.1rem",
              color: "var(--t-medium)",
              marginBottom: "0.8rem",
              fontWeight: 600,
            }}
          >
            Nova Senha *
          </label>
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
            }}
          >
            <input
              id="setup-password"
              type={showPassword ? "text" : "password"}
              name="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setClientError(null);
              }}
              placeholder="Mínimo de 8 caracteres"
              style={{
                width: "100%",
                backgroundColor: "transparent",
                border: "none",
                borderBottom: `1px solid ${
                  hasMinLength ? "#10b981" : "var(--st-medium)"
                }`,
                padding: "1.2rem 4.6rem 1.2rem 0.4rem",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.6rem",
                color: "var(--t-bright)",
                outline: "none",
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
              style={{
                position: "absolute",
                right: "0.4rem",
                background: "none",
                border: "none",
                color: showPassword ? "var(--accent)" : "var(--t-medium)",
                cursor: "pointer",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.2rem",
                fontWeight: 600,
                padding: "0.6rem 0.8rem",
              }}
            >
              {showPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
        </div>

        {/* Confirmar Nova Senha */}
        <div>
          <label
            htmlFor="setup-confirm-password"
            style={{
              display: "block",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.2rem",
              textTransform: "uppercase",
              letterSpacing: "0.1rem",
              color: "var(--t-medium)",
              marginBottom: "0.8rem",
              fontWeight: 600,
            }}
          >
            Confirmar Nova Senha *
          </label>
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
            }}
          >
            <input
              id="setup-confirm-password"
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                setClientError(null);
              }}
              placeholder="Repita a nova senha"
              style={{
                width: "100%",
                backgroundColor: "transparent",
                border: "none",
                borderBottom: `1px solid ${
                  confirmPassword.length > 0
                    ? passwordsMatch
                      ? "#10b981"
                      : "#ef4444"
                    : "var(--st-medium)"
                }`,
                padding: "1.2rem 4.6rem 1.2rem 0.4rem",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.6rem",
                color: "var(--t-bright)",
                outline: "none",
              }}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Ocultar confirmação de senha"
                  : "Mostrar confirmação de senha"
              }
              style={{
                position: "absolute",
                right: "0.4rem",
                background: "none",
                border: "none",
                color: showConfirmPassword
                  ? "var(--accent)"
                  : "var(--t-medium)",
                cursor: "pointer",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.2rem",
                fontWeight: 600,
                padding: "0.6rem 0.8rem",
              }}
            >
              {showConfirmPassword ? "Ocultar" : "Mostrar"}
            </button>
          </div>
        </div>

        {/* Checklist de Validação */}
        <div
          style={{
            padding: "1.4rem 1.6rem",
            backgroundColor: "var(--base)",
            border: "1px solid var(--st-medium)",
            borderRadius: "0.2rem",
            display: "flex",
            flexDirection: "column",
            gap: "0.8rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.9rem",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.2rem",
              color: hasMinLength ? "#10b981" : "var(--t-muted)",
            }}
          >
            <span>{hasMinLength ? "✓" : "•"}</span>
            <span>Mínimo de 8 caracteres</span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.9rem",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.2rem",
              color: passwordsMatch ? "#10b981" : "var(--t-muted)",
            }}
          >
            <span>{passwordsMatch ? "✓" : "•"}</span>
            <span>As duas senhas coincidem</span>
          </div>
        </div>

        {/* Botão de Envio */}
        <div style={{ paddingTop: "0.6rem" }}>
          <button
            type="submit"
            disabled={!canSubmit}
            className="btn btn-default-icon btn-default-accent btn-default-fullwidth slide-right"
            style={{
              cursor: canSubmit ? "pointer" : "not-allowed",
              opacity: canSubmit ? 1 : 0.55,
            }}
          >
            <span
              className="btn-caption"
              style={{
                fontFamily: "var(--_font-accent)",
                fontSize: "1.5rem",
                fontWeight: 700,
              }}
            >
              {isPending
                ? "Ativando sua Conta..."
                : "Salvar Senha e Acessar Portal"}
            </span>
            <i className="btn-icon">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                version="1.1"
                viewBox="0 0 18 18"
                width="18"
                height="18"
                aria-hidden="true"
              >
                <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
              </svg>
            </i>
          </button>
        </div>
      </form>
    </div>
  );
}
