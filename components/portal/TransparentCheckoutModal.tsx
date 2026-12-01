"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  checkInvoicePaymentStatusAction,
  payInvoiceWithCardAction,
  type TransparentCheckoutData,
} from "@/app/actions/portal";

export interface TransparentCheckoutModalProps {
  checkoutData: TransparentCheckoutData;
  onClose: () => void;
  onPaymentConfirmed?: () => void;
}

function formatCardNumber(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function formatPostalCode(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

function formatBrl(amount: number): string {
  return `R$ ${Number(amount || 0).toFixed(2).replace(".", ",")}`;
}

export default function TransparentCheckoutModal({
  checkoutData,
  onClose,
  onPaymentConfirmed,
}: TransparentCheckoutModalProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"PIX" | "CARD" | "BOLETO">("PIX");
  const [copiedField, setCopiedField] = useState<"pix" | "boleto" | null>(null);
  const [isPaid, setIsPaid] = useState(false);
  const [paidMethodLabel, setPaidMethodLabel] = useState("Pix");

  // Estados do formulário de Cartão de Crédito
  const [cardNumber, setCardNumber] = useState("");
  const [holderName, setHolderName] = useState("");
  const [expiry, setExpiry] = useState("");
  const [ccv, setCcv] = useState("");
  const [postalCode, setPostalCode] = useState(
    checkoutData.clientBillingInfo.postalCode
      ? formatPostalCode(checkoutData.clientBillingInfo.postalCode)
      : ""
  );
  const [addressNumber, setAddressNumber] = useState(
    checkoutData.clientBillingInfo.addressNumber || ""
  );
  const [isProcessingCard, setIsProcessingCard] = useState(false);
  const [cardError, setCardError] = useState<string | null>(null);
  const [cardNotice, setCardNotice] = useState<string | null>(null);

  const pollingInFlightRef = useRef(false);

  const needsBillingAddress =
    !checkoutData.clientBillingInfo.postalCode ||
    !checkoutData.clientBillingInfo.addressNumber;

  // Bloqueia fechamento por Esc durante processamento de cartão
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isProcessingCard) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isProcessingCard, onClose]);

  // Polling silencioso de 5s para confirmação automática de pagamento (especialmente Pix)
  useEffect(() => {
    if (isPaid) return;

    let cancelled = false;

    const runCheck = async () => {
      if (cancelled || pollingInFlightRef.current || isProcessingCard) return;
      pollingInFlightRef.current = true;
      try {
        const res = await checkInvoicePaymentStatusAction(checkoutData.invoiceId);
        if (!cancelled && res.success && res.status === "PAID") {
          setPaidMethodLabel("Pix");
          setIsPaid(true);
          router.refresh();
          onPaymentConfirmed?.();
        }
      } catch {
        // polling silencioso não interrompe a navegação do cliente
      } finally {
        pollingInFlightRef.current = false;
      }
    };

    const intervalId = window.setInterval(runCheck, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [checkoutData.invoiceId, isPaid, isProcessingCard, onPaymentConfirmed, router]);

  const handleCopy = async (text: string, field: "pix" | "boleto") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 2500);
    } catch {
      setCopiedField(null);
    }
  };

  const handleCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCardError(null);
    setCardNotice(null);

    const cleanDigits = cardNumber.replace(/\D/g, "");
    const cleanExpiry = expiry.replace(/\D/g, "");
    const cleanCcv = ccv.replace(/\D/g, "");

    if (cleanDigits.length < 13 || cleanDigits.length > 16) {
      setCardError("Informe um número de cartão válido.");
      return;
    }
    if (!holderName.trim()) {
      setCardError("Informe o nome impresso no cartão.");
      return;
    }
    if (cleanExpiry.length !== 4) {
      setCardError("Informe a validade no formato MM/AA.");
      return;
    }
    const expiryMonth = cleanExpiry.slice(0, 2);
    const expiryYear = `20${cleanExpiry.slice(2, 4)}`;
    if (Number(expiryMonth) < 1 || Number(expiryMonth) > 12) {
      setCardError("Mês de validade inválido.");
      return;
    }
    if (cleanCcv.length < 3 || cleanCcv.length > 4) {
      setCardError("Informe o código de segurança (CVV) com 3 ou 4 dígitos.");
      return;
    }

    const cleanCep = postalCode.replace(/\D/g, "");
    if (needsBillingAddress && cleanCep.length !== 8) {
      setCardError("Informe um CEP válido com 8 dígitos.");
      return;
    }
    if (needsBillingAddress && !addressNumber.trim()) {
      setCardError("Informe o número do endereço.");
      return;
    }

    setIsProcessingCard(true);
    try {
      const res = await payInvoiceWithCardAction({
        invoiceId: checkoutData.invoiceId,
        holderName: holderName.trim(),
        cardNumber: cleanDigits,
        expiryMonth,
        expiryYear,
        ccv: cleanCcv,
        ...(needsBillingAddress
          ? {
              postalCode: cleanCep,
              addressNumber: addressNumber.trim(),
            }
          : {}),
      });

      if (!res.success) {
        setCardError(
          res.error ||
            "Pagamento recusado pela operadora do cartão. Verifique os dados ou tente via Pix."
        );
        return;
      }

      if (res.status === "PAID") {
        setPaidMethodLabel("Cartão de Crédito");
        setIsPaid(true);
        router.refresh();
        onPaymentConfirmed?.();
      } else {
        setCardNotice(
          "Pagamento enviado para validação da operadora. Assim que confirmado, sua fatura será atualizada automaticamente."
        );
      }
    } catch {
      setCardError(
        "Não foi possível processar o pagamento agora. Tente novamente ou utilize o Pix."
      );
    } finally {
      setIsProcessingCard(false);
    }
  };

  const formattedDueDate = new Date(checkoutData.dueDate).toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
  });

  const inputStyle: React.CSSProperties = {
    width: "100%",
    height: "4.4rem",
    padding: "0 1.4rem",
    backgroundColor: "var(--base)",
    border: "1px solid var(--st-medium)",
    color: "var(--t-bright)",
    fontFamily: "var(--_font-accent)",
    fontSize: "1.3rem",
    borderRadius: "0.3rem",
    outline: "none",
    boxSizing: "border-box",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontFamily: "var(--_font-accent)",
    fontSize: "1.1rem",
    textTransform: "uppercase",
    color: "var(--t-medium)",
    marginBottom: "0.6rem",
    fontWeight: 700,
    letterSpacing: "0.04em",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Pagamento da fatura ${checkoutData.invoiceNumber}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessingCard) {
          onClose();
        }
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10050,
        backgroundColor: "rgba(0, 0, 0, 0.82)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1.6rem",
      }}
    >
      <div
        style={{
          backgroundColor: "var(--base-tint)",
          border: "1px solid var(--st-medium)",
          maxWidth: "620px",
          width: "100%",
          maxHeight: "92vh",
          overflowY: "auto",
          borderRadius: "0.6rem",
          padding: "3rem",
          position: "relative",
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
        }}
      >
        {/* Cabeçalho da Fatura */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "1.6rem",
            paddingBottom: "2rem",
            borderBottom: "1px solid var(--st-medium)",
            marginBottom: "2.2rem",
          }}
        >
          <div style={{ flex: 1 }}>
            <span
              style={{
                display: "inline-block",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.1rem",
                textTransform: "uppercase",
                color: "var(--accent)",
                fontWeight: 700,
                letterSpacing: "0.08em",
                marginBottom: "0.4rem",
              }}
            >
              Checkout Seguro MindSite · {checkoutData.invoiceNumber}
            </span>
            <h3
              style={{
                margin: "0 0 0.6rem 0",
                fontSize: "2.4rem",
                fontFamily: "var(--_font-default)",
                fontWeight: 700,
                color: "var(--t-bright)",
              }}
            >
              {formatBrl(checkoutData.totalAmount)}
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: "1.25rem",
                fontFamily: "var(--_font-accent)",
                color: "var(--t-medium)",
              }}
            >
              Vencimento:{" "}
              <strong style={{ color: "var(--t-bright)" }}>{formattedDueDate}</strong>
            </p>
          </div>

          <button
            type="button"
            disabled={isProcessingCard}
            onClick={onClose}
            aria-label="Fechar janela de pagamento"
            style={{
              background: "none",
              border: "none",
              color: "var(--t-muted)",
              fontSize: "2rem",
              lineHeight: 1,
              padding: "0.4rem",
              cursor: isProcessingCard ? "not-allowed" : "pointer",
              opacity: isProcessingCard ? 0.4 : 1,
            }}
          >
            ✕
          </button>
        </div>

        {/* Resumo Compacto dos Itens */}
        {checkoutData.items.length > 0 && !isPaid && (
          <div
            style={{
              backgroundColor: "var(--base)",
              border: "1px solid var(--st-medium)",
              borderRadius: "0.4rem",
              padding: "1.4rem 1.6rem",
              marginBottom: "2.2rem",
              display: "flex",
              flexDirection: "column",
              gap: "0.7rem",
            }}
          >
            {checkoutData.items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "1.2rem",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.2rem",
                }}
              >
                <span style={{ color: "var(--t-medium)" }}>{item.description}</span>
                <strong style={{ color: "var(--t-bright)", whiteSpace: "nowrap" }}>
                  {formatBrl(item.amount)}
                </strong>
              </div>
            ))}
          </div>
        )}

        {/* Tela de Confirmação de Pagamento */}
        {isPaid ? (
          <div
            style={{
              textAlign: "center",
              padding: "3rem 1.5rem",
              backgroundColor: "rgba(16, 185, 129, 0.08)",
              border: "1px solid rgba(16, 185, 129, 0.35)",
              borderRadius: "0.5rem",
            }}
          >
            <div
              style={{
                width: "5.6rem",
                height: "5.6rem",
                borderRadius: "50%",
                backgroundColor: "#10b981",
                color: "#ffffff",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "2.8rem",
                fontWeight: 700,
                marginBottom: "1.6rem",
              }}
            >
              ✓
            </div>
            <h4
              style={{
                margin: "0 0 0.8rem 0",
                fontSize: "2.2rem",
                fontFamily: "var(--_font-default)",
                fontWeight: 700,
                color: "var(--t-bright)",
              }}
            >
              Pagamento confirmado!
            </h4>
            <p
              style={{
                margin: "0 0 2.4rem 0",
                fontSize: "1.35rem",
                lineHeight: 1.6,
                color: "var(--t-medium)",
                fontFamily: "var(--_font-accent)",
              }}
            >
              Recebemos o pagamento da fatura{" "}
              <strong style={{ color: "var(--t-bright)" }}>
                {checkoutData.invoiceNumber}
              </strong>{" "}
              no valor de{" "}
              <strong style={{ color: "var(--t-bright)" }}>
                {formatBrl(checkoutData.totalAmount)}
              </strong>{" "}
              via {paidMethodLabel}. O recibo foi enviado para o seu e-mail.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="btn btn-default-icon btn-default-accent"
              style={{
                height: "4.6rem",
                padding: "0 2.8rem",
                fontSize: "1.3rem",
                fontFamily: "var(--_font-accent)",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Voltar para Faturas
            </button>
          </div>
        ) : (
          <>
            {/* Navegação de 3 Abas: Pix, Cartão de Crédito e Boleto */}
            <div
              role="tablist"
              aria-label="Formas de pagamento"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "0.8rem",
                marginBottom: "2.4rem",
              }}
            >
              {(
                [
                  { id: "PIX", label: "Pix" },
                  { id: "CARD", label: "Cartão de Crédito" },
                  { id: "BOLETO", label: "Boleto" },
                ] as const
              ).map((tab) => {
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    disabled={isProcessingCard}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setCardError(null);
                    }}
                    style={{
                      height: "4.2rem",
                      padding: "0 1rem",
                      borderRadius: "0.3rem",
                      border: `1px solid ${
                        isSelected ? "var(--accent)" : "var(--st-medium)"
                      }`,
                      backgroundColor: isSelected ? "var(--accent)" : "var(--base)",
                      color: isSelected ? "#ffffff" : "var(--t-bright)",
                      fontFamily: "var(--_font-accent)",
                      fontSize: "1.2rem",
                      fontWeight: 700,
                      cursor: isProcessingCard ? "not-allowed" : "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* ABA 1: PIX */}
            {activeTab === "PIX" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                {checkoutData.pixQrCode ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "1.2rem",
                    }}
                  >
                    <div
                      style={{
                        backgroundColor: "#ffffff",
                        padding: "1.4rem",
                        borderRadius: "0.6rem",
                        border: "1px solid #e5e7eb",
                        display: "inline-flex",
                      }}
                    >
                      <img
                        src={`data:image/png;base64,${checkoutData.pixQrCode}`}
                        alt={`QR Code Pix da fatura ${checkoutData.invoiceNumber}`}
                        width={210}
                        height={210}
                        style={{ display: "block", width: "210px", height: "210px" }}
                      />
                    </div>
                    <span
                      style={{
                        fontFamily: "var(--_font-accent)",
                        fontSize: "1.2rem",
                        color: "var(--t-medium)",
                        textAlign: "center",
                      }}
                    >
                      Aponte a câmera do aplicativo do seu banco para o QR Code acima.
                    </span>
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "2rem",
                      backgroundColor: "var(--base)",
                      border: "1px dashed var(--st-medium)",
                      borderRadius: "0.4rem",
                      textAlign: "center",
                      fontFamily: "var(--_font-accent)",
                      fontSize: "1.25rem",
                      color: "var(--t-medium)",
                    }}
                  >
                    QR Code Pix indisponível no momento. Utilize o código Copia e Cola abaixo ou outra forma de pagamento.
                  </div>
                )}

                {checkoutData.pixCopyPaste && (
                  <div>
                    <label style={labelStyle}>Código Pix Copia e Cola</label>
                    <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap" }}>
                      <input
                        type="text"
                        readOnly
                        value={checkoutData.pixCopyPaste}
                        onFocus={(e) => e.currentTarget.select()}
                        style={{ ...inputStyle, flex: "1 1 260px" }}
                      />
                      <button
                        type="button"
                        onClick={() => handleCopy(checkoutData.pixCopyPaste!, "pix")}
                        className="btn btn-default-icon btn-default-accent"
                        style={{
                          height: "4.4rem",
                          padding: "0 2rem",
                          fontSize: "1.25rem",
                          fontFamily: "var(--_font-accent)",
                          fontWeight: 700,
                          backgroundColor:
                            copiedField === "pix" ? "#10b981" : undefined,
                          borderColor:
                            copiedField === "pix" ? "#10b981" : undefined,
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {copiedField === "pix" ? "✓ Copiado!" : "Copiar código Pix"}
                      </button>
                    </div>
                  </div>
                )}

                <div
                  style={{
                    padding: "1.2rem 1.6rem",
                    backgroundColor: "rgba(0, 43, 186, 0.08)",
                    border: "1px solid rgba(0, 43, 186, 0.25)",
                    borderRadius: "0.4rem",
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.2rem",
                    color: "var(--t-bright)",
                    display: "flex",
                    alignItems: "center",
                    gap: "1rem",
                  }}
                >
                  <span
                    style={{
                      width: "0.9rem",
                      height: "0.9rem",
                      borderRadius: "50%",
                      backgroundColor: "#10b981",
                      flexShrink: 0,
                    }}
                  />
                  <span>
                    Aguardando pagamento Pix. A confirmação é automática em poucos segundos após a aprovação no banco.
                  </span>
                </div>
              </div>
            )}

            {/* ABA 2: CARTÃO DE CRÉDITO */}
            {activeTab === "CARD" && (
              <form
                onSubmit={handleCardSubmit}
                style={{ display: "flex", flexDirection: "column", gap: "1.6rem" }}
              >
                {cardError && (
                  <div
                    role="alert"
                    style={{
                      padding: "1.2rem 1.5rem",
                      backgroundColor: "rgba(239, 68, 68, 0.12)",
                      border: "1px solid rgba(239, 68, 68, 0.35)",
                      color: "#ef4444",
                      borderRadius: "0.3rem",
                      fontFamily: "var(--_font-accent)",
                      fontSize: "1.25rem",
                      lineHeight: 1.45,
                    }}
                  >
                    {cardError}
                  </div>
                )}

                {cardNotice && (
                  <div
                    style={{
                      padding: "1.2rem 1.5rem",
                      backgroundColor: "rgba(16, 185, 129, 0.1)",
                      border: "1px solid rgba(16, 185, 129, 0.35)",
                      color: "#10b981",
                      borderRadius: "0.3rem",
                      fontFamily: "var(--_font-accent)",
                      fontSize: "1.25rem",
                      lineHeight: 1.45,
                    }}
                  >
                    {cardNotice}
                  </div>
                )}

                <div>
                  <label htmlFor="checkout-card-number" style={labelStyle}>
                    Número do cartão
                  </label>
                  <input
                    id="checkout-card-number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="cc-number"
                    required
                    disabled={isProcessingCard}
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    placeholder="0000 0000 0000 0000"
                    style={inputStyle}
                  />
                </div>

                <div>
                  <label htmlFor="checkout-card-holder" style={labelStyle}>
                    Nome impresso no cartão
                  </label>
                  <input
                    id="checkout-card-holder"
                    type="text"
                    autoComplete="cc-name"
                    required
                    disabled={isProcessingCard}
                    value={holderName}
                    onChange={(e) => setHolderName(e.target.value.toUpperCase())}
                    placeholder="NOME COMO ESTÁ NO CARTÃO"
                    style={inputStyle}
                  />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: "1.4rem",
                  }}
                >
                  <div>
                    <label htmlFor="checkout-card-expiry" style={labelStyle}>
                      Validade (MM/AA)
                    </label>
                    <input
                      id="checkout-card-expiry"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      required
                      disabled={isProcessingCard}
                      value={expiry}
                      onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                      placeholder="MM/AA"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label htmlFor="checkout-card-ccv" style={labelStyle}>
                      CVV
                    </label>
                    <input
                      id="checkout-card-ccv"
                      type="password"
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      required
                      disabled={isProcessingCard}
                      value={ccv}
                      onChange={(e) =>
                        setCcv(e.target.value.replace(/\D/g, "").slice(0, 4))
                      }
                      placeholder="000"
                      style={inputStyle}
                    />
                  </div>
                </div>

                {needsBillingAddress && (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.2fr 0.8fr",
                      gap: "1.4rem",
                      paddingTop: "0.4rem",
                    }}
                  >
                    <div>
                      <label htmlFor="checkout-card-cep" style={labelStyle}>
                        CEP de cobrança
                      </label>
                      <input
                        id="checkout-card-cep"
                        type="text"
                        inputMode="numeric"
                        autoComplete="postal-code"
                        required
                        disabled={isProcessingCard}
                        value={postalCode}
                        onChange={(e) => setPostalCode(formatPostalCode(e.target.value))}
                        placeholder="00000-000"
                        style={inputStyle}
                      />
                    </div>
                    <div>
                      <label htmlFor="checkout-card-number-addr" style={labelStyle}>
                        Número
                      </label>
                      <input
                        id="checkout-card-number-addr"
                        type="text"
                        required
                        disabled={isProcessingCard}
                        value={addressNumber}
                        onChange={(e) => setAddressNumber(e.target.value)}
                        placeholder="Ex: 120"
                        style={inputStyle}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isProcessingCard}
                  className="btn btn-default-icon btn-default-accent"
                  style={{
                    marginTop: "0.8rem",
                    width: "100%",
                    height: "4.8rem",
                    fontSize: "1.35rem",
                    fontFamily: "var(--_font-accent)",
                    fontWeight: 700,
                    justifyContent: "center",
                    cursor: isProcessingCard ? "not-allowed" : "pointer",
                    opacity: isProcessingCard ? 0.75 : 1,
                  }}
                >
                  {isProcessingCard
                    ? "Processando pagamento..."
                    : `Pagar ${formatBrl(checkoutData.totalAmount)}`}
                </button>

                <p
                  style={{
                    margin: 0,
                    textAlign: "center",
                    fontSize: "1.15rem",
                    fontFamily: "var(--_font-accent)",
                    color: "var(--t-muted)",
                  }}
                >
                  Ambiente criptografado. Seus dados de cartão não são armazenados pela MindSite.
                </p>
              </form>
            )}

            {/* ABA 3: BOLETO BANCÁRIO */}
            {activeTab === "BOLETO" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "2rem" }}>
                {checkoutData.boletoBarcode ? (
                  <div>
                    <label style={labelStyle}>Linha Digitável do Boleto</label>
                    <div style={{ display: "flex", gap: "0.8rem", flexWrap: "wrap" }}>
                      <input
                        type="text"
                        readOnly
                        value={checkoutData.boletoBarcode}
                        onFocus={(e) => e.currentTarget.select()}
                        style={{ ...inputStyle, flex: "1 1 260px" }}
                      />
                      <button
                        type="button"
                        onClick={() => handleCopy(checkoutData.boletoBarcode!, "boleto")}
                        className="btn btn-default-icon btn-default-accent"
                        style={{
                          height: "4.4rem",
                          padding: "0 2rem",
                          fontSize: "1.25rem",
                          fontFamily: "var(--_font-accent)",
                          fontWeight: 700,
                          backgroundColor:
                            copiedField === "boleto" ? "#10b981" : undefined,
                          borderColor:
                            copiedField === "boleto" ? "#10b981" : undefined,
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {copiedField === "boleto"
                          ? "✓ Copiado!"
                          : "Copiar código de barras"}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "1.8rem",
                      backgroundColor: "var(--base)",
                      border: "1px dashed var(--st-medium)",
                      borderRadius: "0.4rem",
                      fontFamily: "var(--_font-accent)",
                      fontSize: "1.25rem",
                      color: "var(--t-medium)",
                    }}
                  >
                    Linha digitável ainda em registro bancário. Você pode baixar o PDF abaixo ou pagar instantaneamente via Pix.
                  </div>
                )}

                {checkoutData.bankSlipUrl && (
                  <a
                    href={checkoutData.bankSlipUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-default-icon btn-default-outline"
                    style={{
                      width: "100%",
                      height: "4.6rem",
                      justifyContent: "center",
                      fontSize: "1.3rem",
                      fontFamily: "var(--_font-accent)",
                      fontWeight: 700,
                      borderColor: "var(--accent)",
                      color: "var(--accent)",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "0.8rem",
                      borderRadius: "0.3rem",
                      boxSizing: "border-box",
                    }}
                  >
                    Baixar Boleto (PDF) ↗
                  </a>
                )}

                <div
                  style={{
                    padding: "1.4rem 1.6rem",
                    backgroundColor: "var(--base)",
                    border: "1px solid var(--st-medium)",
                    borderRadius: "0.4rem",
                    fontFamily: "var(--_font-accent)",
                    fontSize: "1.2rem",
                    lineHeight: 1.55,
                    color: "var(--t-medium)",
                  }}
                >
                  Este boleto é registrado e aparece automaticamente no{" "}
                  <strong style={{ color: "var(--t-bright)" }}>DDA</strong> (Débito Direto Autorizado) do seu banco. O próprio documento também inclui QR Code Pix para compensação imediata.
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
