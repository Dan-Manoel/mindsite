"use client";

import {
  Suspense,
  type FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "next/navigation";
import { CommonLoadItem } from "@/components/animations/CommonLoadAnimation";
import TextScramble from "@/components/animations/TextScramble";
import { sendContactLead } from "@/app/actions/contact";
import { templatesData } from "@/data/templates";
import { getStoredUtmParams, trackLeadSubmit } from "@/lib/analytics";

type FormStatus = "idle" | "sending" | "success" | "error";

function ContactFormContent() {
  const searchParams = useSearchParams();
  const service = searchParams.get("service")?.trim() || "";
  const refParam = searchParams.get("ref")?.trim() || "";
  const origemParam = searchParams.get("origem")?.trim() || "";

  const selectedTemplate = useMemo(() => {
    if (service !== "template" || !refParam) return null;
    return templatesData.find((t) => t.slug === refParam) ?? null;
  }, [service, refParam]);

  const prefillMessage = useMemo(() => {
    if (!selectedTemplate) return "";
    return `Olá! Testei o modelo ${selectedTemplate.title} na vitrine da MindSite e gostaria de um orçamento para adaptá-lo ao meu negócio.`;
  }, [selectedTemplate]);

  const [status, setStatus] = useState<FormStatus>("idle");
  const [feedback, setFeedback] = useState<string>("");
  const [message, setMessage] = useState<string>(prefillMessage);
  const lastPrefillRef = useRef<string>(prefillMessage);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (prefillMessage !== lastPrefillRef.current) {
      setMessage((prev) =>
        prev === "" || prev === lastPrefillRef.current ? prefillMessage : prev,
      );
      lastPrefillRef.current = prefillMessage;
    }
  }, [prefillMessage]);

  const isSubmitting = status === "sending";
  const isSuccess = status === "success";

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSubmitting) return;

    setStatus("sending");
    setFeedback("");

    const form = e.currentTarget;
    const formData = new FormData(form);
    const storedUtms = getStoredUtmParams();

    const resolvedSource =
      origemParam ||
      (service === "template" ? "template_preview" : "contact_form");
    const resolvedTemplateRef = selectedTemplate
      ? selectedTemplate.title
      : refParam;
    const resolvedTemplateSlug = selectedTemplate?.slug || refParam || undefined;

    if (resolvedTemplateRef) {
      formData.set("templateRef", resolvedTemplateRef);
    }
    if (resolvedSource) {
      formData.set("source", resolvedSource);
    }
    if (storedUtms.utm_source) formData.set("utmSource", storedUtms.utm_source);
    if (storedUtms.utm_medium) formData.set("utmMedium", storedUtms.utm_medium);
    if (storedUtms.utm_campaign) {
      formData.set("utmCampaign", storedUtms.utm_campaign);
    }
    if (storedUtms.utm_term) formData.set("utmTerm", storedUtms.utm_term);
    if (storedUtms.utm_content) {
      formData.set("utmContent", storedUtms.utm_content);
    }
    if (storedUtms.gclid) formData.set("gclid", storedUtms.gclid);
    if (storedUtms.fbclid) formData.set("fbclid", storedUtms.fbclid);

    try {
      const result = await sendContactLead(formData);

      if (result.error) {
        setStatus("error");
        setFeedback(
          result.message ||
            "Ocorreu um erro ao enviar. Por favor, tente novamente em alguns instantes.",
        );
        return;
      }

      trackLeadSubmit(resolvedSource, resolvedTemplateSlug);

      setStatus("success");
      setFeedback(
        result.message ||
          "Obrigado pela sua mensagem! Entraremos em contato o mais breve possível.",
      );
      form.reset();
      setMessage("");
    } catch (err: unknown) {
      console.error("[ContactForm Error]:", err);
      setStatus("error");
      setFeedback(
        "A solicitação falhou devido a uma instabilidade temporária. Por favor, tente novamente.",
      );
    }
  }

  function handleReset() {
    setStatus("idle");
    setFeedback("");
    setMessage(prefillMessage);
    if (formRef.current) {
      formRef.current.reset();
    }
  }

  return (
    <div className="mxd-block contact">
      <div className="mxd-form-container">
        {/* Bloco de Sucesso / Feedback Visual Oficial */}
        {isSuccess && (
          <div
            className="form__reply centered text-center is-visible"
            role="status"
            aria-live="polite"
          >
            <i
              className="ph-fill ph-smiley-wink reply__icon"
              aria-hidden="true"
            />
            <p className="reply__title">Pronto!</p>
            <span className="reply__text">{feedback}</span>
            <div style={{ marginTop: "1.6rem" }}>
              <button
                type="button"
                className="btn btn-line"
                onClick={handleReset}
              >
                <span className="btn-caption">Enviar outra mensagem</span>
              </button>
            </div>
          </div>
        )}

        {/* Badge sutil de Message Match quando o usuário vem de um Preview ao Vivo */}
        {!isSuccess && selectedTemplate ? (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.8rem",
              marginBottom: "2.2rem",
              padding: "0.7rem 1.4rem",
              border: "1px solid var(--accent)",
              borderRadius: "0.2rem",
              backgroundColor: "rgba(0, 43, 186, 0.08)",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.2rem",
              fontWeight: 600,
              letterSpacing: "0.04em",
              color: "var(--t-bright)",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: "0.7rem",
                height: "0.7rem",
                borderRadius: "50%",
                backgroundColor: "var(--accent)",
                display: "inline-block",
                flexShrink: 0,
              }}
            />
            <span>
              Modelo selecionado:{" "}
              <strong style={{ color: "var(--accent)" }}>
                {selectedTemplate.title}
              </strong>
            </span>
          </div>
        ) : null}

        {/* Formulário com Interações e Acessibilidade */}
        <form
          ref={formRef}
          className={`form contact-form${isSuccess ? " is-hidden" : ""}`}
          id="contact-form"
          onSubmit={handleSubmit}
          noValidate={false}
        >
          {/* Honeypot field contra bots de spam */}
          <input
            type="text"
            name="_gotcha"
            style={{ display: "none" }}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
          />

          <div className="container-fluid p-0">
            <div className="row gx-0">
              <CommonLoadItem index={0}>
                <div className="col-12 col-md-6 mxd-grid-item loading-item">
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    placeholder="Seu nome*"
                    required
                    disabled={isSubmitting}
                    aria-required="true"
                    aria-label="Seu nome"
                  />
                </div>
              </CommonLoadItem>

              <CommonLoadItem index={1}>
                <div className="col-12 col-md-6 mxd-grid-item loading-item">
                  <input
                    type="text"
                    name="company"
                    autoComplete="organization"
                    placeholder="Nome da empresa"
                    disabled={isSubmitting}
                    aria-label="Nome da empresa"
                  />
                </div>
              </CommonLoadItem>

              <CommonLoadItem index={2}>
                <div className="col-12 col-md-6 mxd-grid-item loading-item">
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="Email*"
                    required
                    disabled={isSubmitting}
                    aria-required="true"
                    aria-label="Seu endereço de e-mail"
                  />
                </div>
              </CommonLoadItem>

              <CommonLoadItem index={3}>
                <div className="col-12 col-md-6 mxd-grid-item loading-item">
                  <input
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    placeholder="Telefone"
                    disabled={isSubmitting}
                    aria-label="Seu número de telefone de contato"
                  />
                </div>
              </CommonLoadItem>

              <CommonLoadItem index={4}>
                <div className="col-12 mxd-grid-item loading-item">
                  <textarea
                    name="message"
                    placeholder="Algumas palavras sobre o seu projeto*"
                    required
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    disabled={isSubmitting}
                    rows={4}
                    aria-required="true"
                    aria-label="Algumas palavras sobre o seu projeto"
                  />
                </div>
              </CommonLoadItem>

              <CommonLoadItem index={5}>
                <div className="col-12 mxd-grid-item loading-item">
                  <button
                    className="btn btn-default-icon btn-default-accent slide-right"
                    type="submit"
                    disabled={isSubmitting}
                    aria-busy={isSubmitting}
                  >
                    {isSubmitting ? (
                      <span className="btn-caption">Enviando…</span>
                    ) : (
                      <TextScramble className="btn-caption mxd-scramble">
                        Enviar
                      </TextScramble>
                    )}
                    <i className="btn-icon" aria-hidden="true">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        version="1.1"
                        viewBox="0 0 18 18"
                        aria-hidden
                      >
                        <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                      </svg>
                    </i>
                  </button>
                </div>
              </CommonLoadItem>
            </div>
          </div>
        </form>

        {/* Mensagem de Erro / Validação */}
        {status === "error" && feedback ? (
          <div
            role="alert"
            style={{
              marginTop: "2rem",
              padding: "1rem 1.25rem",
              borderRadius: "6px",
              backgroundColor: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <i
              className="ph-bold ph-warning-circle"
              style={{ color: "#ef4444", fontSize: "1.25rem", flexShrink: 0 }}
              aria-hidden="true"
            />
            <p
              className="reply__text"
              style={{
                color: "#fca5a5",
                margin: 0,
                fontSize: "0.95rem",
                lineHeight: 1.4,
              }}
            >
              {feedback}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function ContactForm() {
  return (
    <Suspense fallback={null}>
      <ContactFormContent />
    </Suspense>
  );
}
