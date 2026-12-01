"use client";

import React, { useEffect, useMemo, useState } from "react";
import { blogPosts } from "@/data/blogPosts";
import { sendBlogArticlesToClientsAction } from "@/app/actions/admin";

export interface BlogDigestClientOption {
  userId: string;
  name: string;
  companyName: string;
  email: string;
}

export interface SendBlogArticlesModalProps {
  isOpen: boolean;
  onClose: () => void;
  clients: BlogDigestClientOption[];
  onSent?: (summary: { sentCount: number; failedCount: number }) => void;
}

export default function SendBlogArticlesModal({
  isOpen,
  onClose,
  clients,
  onSent,
}: SendBlogArticlesModalProps) {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    blogPosts[0] ? [blogPosts[0].slug] : []
  );
  const [selectedClientIds, setSelectedClientIds] = useState<string[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [customIntro, setCustomIntro] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<{
    sentCount: number;
    failedCount: number;
    failedEmails: string[];
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSending) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSending, onClose]);

  const filteredClients = useMemo(() => {
    const term = clientSearch.trim().toLowerCase();
    if (!term) return clients;
    return clients.filter(
      (c) =>
        (c.name || "").toLowerCase().includes(term) ||
        (c.companyName || "").toLowerCase().includes(term) ||
        (c.email || "").toLowerCase().includes(term)
    );
  }, [clients, clientSearch]);

  if (!isOpen) return null;

  const toggleArticle = (slug: string) => {
    setErrorMsg(null);
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  };

  const toggleClient = (userId: string) => {
    setErrorMsg(null);
    setSelectedClientIds((prev) =>
      prev.includes(userId)
        ? prev.filter((item) => item !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAllClients = () => {
    setErrorMsg(null);
    setSelectedClientIds(clients.map((c) => c.userId));
  };

  const handleClearClients = () => {
    setErrorMsg(null);
    setSelectedClientIds([]);
  };

  const handleSelectLatestArticle = () => {
    setErrorMsg(null);
    if (blogPosts[0]) {
      setSelectedSlugs([blogPosts[0].slug]);
    }
  };

  const handleResetAndClose = () => {
    if (isSending) return;
    setErrorMsg(null);
    setResult(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setResult(null);

    if (selectedSlugs.length === 0) {
      setErrorMsg("Selecione pelo menos um artigo do blog para enviar.");
      return;
    }

    if (selectedClientIds.length === 0) {
      setErrorMsg("Selecione pelo menos um cliente destinatário.");
      return;
    }

    setIsSending(true);
    try {
      const res = await sendBlogArticlesToClientsAction({
        articleSlugs: selectedSlugs,
        clientIds: selectedClientIds,
        customIntro: customIntro.trim() || undefined,
      });

      if (res.success) {
        const sentCount = res.sentCount ?? 0;
        const failedCount = res.failedCount ?? 0;
        const failedEmails = res.failedEmails ?? [];
        setResult({ sentCount, failedCount, failedEmails });
        onSent?.({ sentCount, failedCount });
      } else {
        setErrorMsg(res.error || "Não foi possível realizar o envio.");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Erro inesperado ao enviar artigos.";
      setErrorMsg(msg);
    } finally {
      setIsSending(false);
    }
  };

  const canSubmit =
    selectedSlugs.length > 0 && selectedClientIds.length > 0 && !isSending;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-blog-modal-title"
      onClick={() => {
        if (!isSending) handleResetAndClose();
      }}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 10000,
        backgroundColor: "rgba(0,0,0,0.85)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: "var(--base-tint)",
          border: "1px solid var(--st-medium)",
          maxWidth: "700px",
          width: "100%",
          padding: "3.5rem",
          borderRadius: "0.4rem",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        {/* Header do Modal */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "0.8rem",
          }}
        >
          <h3
            id="send-blog-modal-title"
            style={{
              fontSize: "2.2rem",
              fontFamily: "var(--_font-default)",
              fontWeight: 700,
              color: "var(--t-bright)",
              margin: 0,
            }}
          >
            Enviar Artigos do Blog
          </h3>
          <button
            type="button"
            disabled={isSending}
            onClick={handleResetAndClose}
            aria-label="Fechar modal"
            style={{
              background: "none",
              border: "none",
              color: "var(--t-muted)",
              fontSize: "2rem",
              cursor: isSending ? "not-allowed" : "pointer",
              opacity: isSending ? 0.4 : 1,
            }}
          >
            ✕
          </button>
        </div>

        <p
          style={{
            fontSize: "1.3rem",
            color: "var(--t-medium)",
            margin: "0 0 2rem 0",
            lineHeight: 1.5,
          }}
        >
          Selecione os artigos publicados no blog da MindSite e escolha os clientes que receberão a curadoria por e-mail.
        </p>

        {/* Mensagem de Erro */}
        {errorMsg && (
          <div
            role="alert"
            style={{
              marginBottom: "1.8rem",
              padding: "1.2rem 1.5rem",
              backgroundColor: "rgba(239, 68, 68, 0.1)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              color: "#ef4444",
              fontFamily: "var(--_font-accent)",
              fontSize: "1.2rem",
              borderRadius: "0.2rem",
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Resumo Final Pós-Envio */}
        {result && (
          <div
            style={{
              marginBottom: "2rem",
              padding: "1.6rem 1.8rem",
              backgroundColor:
                result.failedCount === 0
                  ? "rgba(16, 185, 129, 0.1)"
                  : "rgba(245, 158, 11, 0.1)",
              border: `1px solid ${
                result.failedCount === 0
                  ? "rgba(16, 185, 129, 0.4)"
                  : "rgba(245, 158, 11, 0.4)"
              }`,
              borderRadius: "0.3rem",
              fontFamily: "var(--_font-accent)",
            }}
          >
            <strong
              style={{
                display: "block",
                fontSize: "1.35rem",
                color: result.failedCount === 0 ? "#10b981" : "#f59e0b",
                marginBottom: "0.5rem",
              }}
            >
              Disparo concluído: {result.sentCount} e-mail(s) entregue(s)
              {result.failedCount > 0
                ? `, ${result.failedCount} falha(s)`
                : "."}
            </strong>
            {result.failedEmails.length > 0 && (
              <span
                style={{
                  display: "block",
                  fontSize: "1.15rem",
                  color: "var(--t-medium)",
                  wordBreak: "break-word",
                }}
              >
                Falhas: {result.failedEmails.join(", ")}
              </span>
            )}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="form"
          style={{ display: "flex", flexDirection: "column", gap: "2rem" }}
        >
          {/* ETAPA 1: SELECIONAR ARTIGOS */}
          <div
            style={{
              padding: "1.5rem",
              backgroundColor: "var(--base)",
              border: "1px solid var(--st-medium)",
              borderRadius: "0.2rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
                marginBottom: "1.2rem",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.1rem",
                  textTransform: "uppercase",
                  color: "var(--t-muted)",
                  fontWeight: 700,
                }}
              >
                1. Selecionar Artigos ({selectedSlugs.length}/{blogPosts.length})
              </span>
              <div style={{ display: "flex", gap: "0.8rem", alignItems: "center" }}>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={handleSelectLatestArticle}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#819ffe",
                    fontSize: "1.1rem",
                    fontFamily: "var(--_font-accent)",
                    cursor: isSending ? "not-allowed" : "pointer",
                    textDecoration: "underline",
                    padding: 0,
                  }}
                >
                  Mais recente
                </button>
                <span style={{ color: "var(--st-medium)" }}>|</span>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => setSelectedSlugs(blogPosts.map((p) => p.slug))}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#819ffe",
                    fontSize: "1.1rem",
                    fontFamily: "var(--_font-accent)",
                    cursor: isSending ? "not-allowed" : "pointer",
                    textDecoration: "underline",
                    padding: 0,
                  }}
                >
                  Todos
                </button>
                <span style={{ color: "var(--st-medium)" }}>|</span>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => setSelectedSlugs([])}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--t-muted)",
                    fontSize: "1.1rem",
                    fontFamily: "var(--_font-accent)",
                    cursor: isSending ? "not-allowed" : "pointer",
                    textDecoration: "underline",
                    padding: 0,
                  }}
                >
                  Limpar
                </button>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              {blogPosts.map((post) => {
                const isChecked = selectedSlugs.includes(post.slug);
                return (
                  <label
                    key={post.slug}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "1.2rem",
                      padding: "1.1rem 1.2rem",
                      backgroundColor: isChecked
                        ? "rgba(0, 43, 186, 0.1)"
                        : "var(--base-tint)",
                      border: `1px solid ${
                        isChecked ? "var(--accent)" : "var(--st-medium)"
                      }`,
                      borderRadius: "0.2rem",
                      cursor: isSending ? "not-allowed" : "pointer",
                    }}
                  >
                    <input
                      type="checkbox"
                      disabled={isSending}
                      checked={isChecked}
                      onChange={() => toggleArticle(post.slug)}
                      style={{
                        width: "1.8rem",
                        height: "1.8rem",
                        marginTop: "0.2rem",
                        accentColor: "var(--accent)",
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ flex: 1 }}>
                      <strong
                        style={{
                          display: "block",
                          color: "var(--t-bright)",
                          fontSize: "1.3rem",
                          fontFamily: "var(--_font-default)",
                          lineHeight: 1.35,
                          marginBottom: "0.4rem",
                        }}
                      >
                        {post.title}
                      </strong>
                      <span
                        style={{
                          display: "block",
                          fontFamily: "var(--_font-accent)",
                          fontSize: "1.05rem",
                          color: "var(--t-muted)",
                        }}
                      >
                        {post.category} · {post.publishedAt} · {post.readTime}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* ETAPA 2: SELECIONAR DESTINATÁRIOS */}
          <div
            style={{
              padding: "1.5rem",
              backgroundColor: "var(--base)",
              border: "1px solid var(--st-medium)",
              borderRadius: "0.2rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "1rem",
                marginBottom: "1rem",
              }}
            >
              <span
                style={{
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.1rem",
                  textTransform: "uppercase",
                  color: "var(--t-muted)",
                  fontWeight: 700,
                }}
              >
                2. Selecionar Destinatários ({selectedClientIds.length}/{clients.length})
              </span>
              <div style={{ display: "flex", gap: "0.8rem", alignItems: "center" }}>
                <button
                  type="button"
                  disabled={isSending || clients.length === 0}
                  onClick={handleSelectAllClients}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#819ffe",
                    fontSize: "1.1rem",
                    fontFamily: "var(--_font-accent)",
                    cursor: isSending ? "not-allowed" : "pointer",
                    textDecoration: "underline",
                    padding: 0,
                  }}
                >
                  Selecionar todos
                </button>
                <span style={{ color: "var(--st-medium)" }}>|</span>
                <button
                  type="button"
                  disabled={isSending}
                  onClick={handleClearClients}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--t-muted)",
                    fontSize: "1.1rem",
                    fontFamily: "var(--_font-accent)",
                    cursor: isSending ? "not-allowed" : "pointer",
                    textDecoration: "underline",
                    padding: 0,
                  }}
                >
                  Limpar seleção
                </button>
              </div>
            </div>

            <input
              type="text"
              disabled={isSending}
              value={clientSearch}
              onChange={(e) => setClientSearch(e.target.value)}
              placeholder="Buscar cliente por nome, empresa ou e-mail..."
              style={{
                width: "100%",
                height: "4rem",
                padding: "0 1.2rem",
                marginBottom: "1rem",
                backgroundColor: "var(--base-tint)",
                border: "1px solid var(--st-medium)",
                color: "var(--t-bright)",
                fontFamily: "var(--_font-accent)",
                fontSize: "1.2rem",
                outline: "none",
                borderRadius: "0.2rem",
              }}
            />

            {filteredClients.length === 0 ? (
              <p
                style={{
                  margin: "0.6rem 0 0 0",
                  fontSize: "1.2rem",
                  color: "var(--t-muted)",
                  fontFamily: "var(--_font-accent)",
                }}
              >
                Nenhum cliente encontrado para este filtro.
              </p>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "0.8rem",
                  maxHeight: "200px",
                  overflowY: "auto",
                  paddingRight: "0.4rem",
                }}
              >
                {filteredClients.map((client) => {
                  const isChecked = selectedClientIds.includes(client.userId);
                  return (
                    <label
                      key={client.userId}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "1.2rem",
                        padding: "0.9rem 1.2rem",
                        backgroundColor: isChecked
                          ? "rgba(0, 43, 186, 0.1)"
                          : "var(--base-tint)",
                        border: `1px solid ${
                          isChecked ? "var(--accent)" : "var(--st-medium)"
                        }`,
                        borderRadius: "0.2rem",
                        cursor: isSending ? "not-allowed" : "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        disabled={isSending}
                        checked={isChecked}
                        onChange={() => toggleClient(client.userId)}
                        style={{
                          width: "1.7rem",
                          height: "1.7rem",
                          accentColor: "var(--accent)",
                          flexShrink: 0,
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong
                          style={{
                            display: "block",
                            color: "var(--t-bright)",
                            fontSize: "1.25rem",
                            fontFamily: "var(--_font-accent)",
                          }}
                        >
                          {client.name}
                          {client.companyName && client.companyName !== client.name
                            ? ` (${client.companyName})`
                            : ""}
                        </strong>
                        <span
                          style={{
                            display: "block",
                            fontSize: "1.1rem",
                            color: "var(--t-muted)",
                            fontFamily: "var(--_font-accent)",
                            wordBreak: "break-all",
                          }}
                        >
                          {client.email}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* ETAPA 3: NOTA OPCIONAL */}
          <div
            style={{
              padding: "1.5rem",
              backgroundColor: "var(--base)",
              border: "1px solid var(--st-medium)",
              borderRadius: "0.2rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.8rem",
              }}
            >
              <label
                htmlFor="blog-digest-custom-intro"
                style={{
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.1rem",
                  textTransform: "uppercase",
                  color: "var(--t-muted)",
                  fontWeight: 700,
                }}
              >
                3. Nota Introdutória (Opcional)
              </label>
              <span
                style={{
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.05rem",
                  color: "var(--t-muted)",
                }}
              >
                {customIntro.length}/500
              </span>
            </div>
            <textarea
              id="blog-digest-custom-intro"
              disabled={isSending}
              rows={3}
              maxLength={500}
              value={customIntro}
              onChange={(e) => setCustomIntro(e.target.value)}
              placeholder="Mensagem introdutória opcional (ex: Acabei de publicar este artigo pensando nos desafios que conversamos...)"
              style={{
                width: "100%",
                padding: "1.2rem",
                backgroundColor: "var(--base-tint)",
                border: "1px solid var(--st-medium)",
                color: "var(--t-bright)",
                fontFamily: "var(--_font-default)",
                fontSize: "1.3rem",
                lineHeight: 1.5,
                resize: "vertical",
                outline: "none",
                borderRadius: "0.2rem",
              }}
            />
          </div>

          {/* Resumo e Confirmação */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1.2rem",
              padding: "1.4rem 1.8rem",
              backgroundColor: "var(--base)",
              border: "1px dashed var(--accent)",
              borderRadius: "0.4rem",
            }}
          >
            <span
              style={{
                fontFamily: "var(--_font-accent)",
                fontSize: "1.25rem",
                color: "var(--t-bright)",
                fontWeight: 700,
              }}
            >
              Enviar {selectedSlugs.length} artigo(s) para {selectedClientIds.length} cliente(s)
            </span>

            <div style={{ display: "flex", alignItems: "center", gap: "1.2rem" }}>
              <button
                type="button"
                disabled={isSending}
                onClick={handleResetAndClose}
                style={{
                  padding: "1rem 1.6rem",
                  background: "none",
                  border: "none",
                  fontFamily: "var(--_font-accent)",
                  fontSize: "1.3rem",
                  color: "var(--t-medium)",
                  cursor: isSending ? "not-allowed" : "pointer",
                  opacity: isSending ? 0.5 : 1,
                }}
              >
                Fechar
              </button>
              <button
                type="submit"
                disabled={!canSubmit}
                className="btn btn-default-icon btn-default-accent"
                style={{
                  height: "4.6rem",
                  padding: "0.4rem 0.4rem 0.4rem 1.8rem",
                  fontSize: "1.3rem",
                  opacity: canSubmit ? 1 : 0.5,
                  cursor: canSubmit ? "pointer" : "not-allowed",
                }}
              >
                <span className="btn-caption">
                  {isSending ? "Enviando..." : "Enviar Artigos"}
                </span>
                <i className="btn-icon" style={{ width: "3.4rem", height: "3.4rem" }}>
                  →
                </i>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
