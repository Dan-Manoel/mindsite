import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hashPasswordSetupToken } from "@/lib/passwordSetup";
import { getWhatsAppUrl } from "@/lib/whatsapp";
import CommonLoadAnimation, {
  CommonLoadFade,
} from "@/components/animations/CommonLoadAnimation";
import PasswordSetupForm from "./PasswordSetupForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Definir Senha de Acesso | Portal MindSite",
  description:
    "Ative sua conta no Portal do Cliente MindSite definindo sua senha pessoal de acesso.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function DefinirSenhaPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const resolvedSearchParams = await searchParams;
  const rawToken =
    typeof resolvedSearchParams.token === "string"
      ? resolvedSearchParams.token.trim()
      : "";

  let matchedUser: {
    id: string;
    email: string;
    fullName: string | null;
    companyName: string | null;
  } | null = null;

  if (rawToken.length > 0) {
    const tokenHash = hashPasswordSetupToken(rawToken);
    matchedUser = await prisma.user.findFirst({
      where: {
        passwordSetupToken: tokenHash,
        passwordSetupExpiresAt: { gt: new Date() },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        companyName: true,
      },
    });
  }

  const whatsappNewLinkUrl = getWhatsAppUrl(
    "Olá! Meu link de ativação para definir a senha no Portal do Cliente MindSite expirou. Poderia gerar um novo link?"
  );

  return (
    <CommonLoadAnimation>
      <main
        className="mxd-page-content inner-page-content"
        style={{
          minHeight: "100vh",
          backgroundColor: "var(--base)",
          paddingTop: "clamp(12rem, 16vw, 18rem)",
          paddingBottom: "8rem",
          display: "flex",
          alignItems: "center",
        }}
      >
        <div className="mxd-container grid-l-container" style={{ width: "100%" }}>
          <div className="container-fluid p-0">
            <div className="row g-0 justify-content-center">
              <div className="col-12 col-md-10 col-lg-7 col-xl-6 mxd-grid-item">
                <CommonLoadFade index={0}>
                  <div style={{ marginBottom: "2.5rem" }} className="loading-fade">
                    <Link
                      className="btn-line-icon btn-line-icon-small btn-line-default slide-left"
                      href="/"
                      title="Voltar ao início do site"
                    >
                      <i>
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 256 256"
                          width="14"
                          height="14"
                          fill="currentColor"
                        >
                          <path d="M224,128a8,8,0,0,1-8,8H59.31l58.35,58.34a8,8,0,0,1-11.32,11.32l-72-72a8,8,0,0,1,0-11.32l72-72a8,8,0,0,1,11.32,11.32L59.31,120H216A8,8,0,0,1,224,128Z" />
                        </svg>
                      </i>
                      <span className="btn-caption">Voltar ao Início</span>
                    </Link>
                  </div>
                </CommonLoadFade>

                <CommonLoadFade index={1}>
                  <div
                    className="mxd-block loading-fade"
                    style={{
                      backgroundColor: "var(--base-tint)",
                      border: "1px solid var(--st-medium)",
                      padding: "clamp(3rem, 5vw, 5rem)",
                      position: "relative",
                      borderRadius: "0.2rem",
                      boxShadow: "0 24px 48px rgba(0, 0, 0, 0.08)",
                    }}
                  >
                    {matchedUser ? (
                      <PasswordSetupForm
                        token={rawToken}
                        email={matchedUser.email}
                        clientName={
                          matchedUser.fullName || matchedUser.companyName || ""
                        }
                      />
                    ) : (
                      <div>
                        <span
                          style={{
                            display: "inline-block",
                            color: "#f59e0b",
                            fontFamily: "var(--_font-accent)",
                            letterSpacing: "0.14rem",
                            textTransform: "uppercase",
                            fontSize: "1.1rem",
                            fontWeight: 700,
                            marginBottom: "1.4rem",
                          }}
                        >
                          [ Link Inválido ou Expirado ]
                        </span>

                        <h1
                          style={{
                            fontFamily: "var(--_font-default)",
                            fontSize: "clamp(2.4rem, 3.6vw, 3.4rem)",
                            fontWeight: 700,
                            color: "var(--t-bright)",
                            lineHeight: 1.2,
                            letterSpacing: "-0.03em",
                            margin: "0 0 1.6rem 0",
                          }}
                        >
                          Este link de ativação não está mais disponível.
                        </h1>

                        <p
                          style={{
                            fontFamily: "var(--_font-default)",
                            fontSize: "1.5rem",
                            color: "var(--t-medium)",
                            lineHeight: 1.65,
                            margin: "0 0 3.2rem 0",
                          }}
                        >
                          Por motivos de segurança, o link exclusivo para definição
                          de senha tem uso único e validade de{" "}
                          <strong style={{ color: "var(--t-bright)" }}>
                            72 horas
                          </strong>
                          . Se você ainda não ativou o seu acesso, solicite um novo
                          link diretamente com a nossa equipe no WhatsApp.
                        </p>

                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "1.4rem",
                          }}
                        >
                          <a
                            href={whatsappNewLinkUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-default-icon btn-default-accent btn-default-fullwidth slide-right"
                          >
                            <span
                              className="btn-caption"
                              style={{
                                fontFamily: "var(--_font-accent)",
                                fontSize: "1.5rem",
                                fontWeight: 700,
                              }}
                            >
                              Solicitar Novo Link no WhatsApp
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
                          </a>

                          <Link
                            href="/login"
                            style={{
                              display: "block",
                              textAlign: "center",
                              padding: "1.4rem 2rem",
                              border: "1px solid var(--st-medium)",
                              color: "var(--t-bright)",
                              fontFamily: "var(--_font-accent)",
                              fontSize: "1.3rem",
                              fontWeight: 600,
                              textDecoration: "none",
                              borderRadius: "0.2rem",
                            }}
                          >
                            Já tenho senha — Ir para o Login
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                </CommonLoadFade>
              </div>
            </div>
          </div>
        </div>
      </main>
    </CommonLoadAnimation>
  );
}
