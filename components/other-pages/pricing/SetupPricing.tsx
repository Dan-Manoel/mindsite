"use client";

import BlurSection from "@/components/animations/BlurSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";

interface SetupOptionItem {
  iconClass: string;
  title: string;
  description: string;
  label: string;
  ctaLabel: string;
  trackingLocation: string;
  whatsappMessage: string;
}

const SETUP_OPTIONS: SetupOptionItem[] = [
  {
    iconClass: "ph ph-layout",
    title: "Templates",
    description:
      "Escolha um dos modelos navegáveis da nossa vitrine. Personalizamos identidade visual, textos, imagens e links para entregar sua página profissional em tempo recorde e com investimento acessível.",
    label: "VALORES VARIADOS · ENTREGA ÁGIL",
    ctaLabel: "SOLICITAR ORÇAMENTO",
    trackingLocation: "pricing_setup_templates",
    whatsappMessage:
      "Olá, vim da página de planos e quero um orçamento para um site a partir de um Template da vitrine.",
  },
  {
    iconClass: "ph ph-code",
    title: "Personalizado",
    description:
      "Criado sob medida para a sua marca — desde uma landing page exclusiva para Google Ads até sites institucionais completos ou lojas virtuais com checkout integrado.",
    label: "ORÇAMENTO CONFORME ESCOPO",
    ctaLabel: "SOLICITAR ORÇAMENTO",
    trackingLocation: "pricing_setup_custom",
    whatsappMessage:
      "Olá, vim da página de planos e quero um orçamento para um projeto personalizado.",
  },
  {
    iconClass: "ph ph-rocket",
    title: "SaaS e Portais",
    description:
      "Sistemas web completos, áreas logadas de clientes, dashboards financeiros, integrações com APIs e automações construídas exatamente para a rotina da sua operação.",
    label: "PROJETO DEDICADO · SOB CONSULTA",
    ctaLabel: "FALAR SOBRE MEU PROJETO",
    trackingLocation: "pricing_setup_saas",
    whatsappMessage:
      "Olá, vim da página de planos e gostaria de conversar sobre um sistema web ou SaaS.",
  },
];

export default function SetupPricing() {
  return (
    <BlurSection
      id="setup-pricing"
      className="mxd-section padding-top-manifest-m padding-bottom-tag-m-desktop"
    >
      <div className="mxd-container grid-l-container">
        {/* Cabeçalho da Etapa 01 */}
        <div className="mxd-block mxd-pricing-stage-header">
          <div className="container-fluid p-0">
            <div className="row g-0">
              <div className="col-12 mxd-grid-item">
                <CommonScrollAnimated
                  className="anim-uni-in-up"
                  as="div"
                  animation="inUp"
                >
                  <span className="mxd-pricing-eyebrow">
                    [ ETAPA 01 — CONSTRUÇÃO DO PROJETO · PAGAMENTO ÚNICO ]
                  </span>
                </CommonScrollAnimated>
                <div className="mxd-pricing-stage-title">
                  <CommonAnimatedText
                    as="h2"
                    className="mxd-split-lines"
                    animation="splitLines"
                  >
                    Desenvolvimento sob medida para o seu momento.
                  </CommonAnimatedText>
                </div>
                <CommonScrollAnimated
                  className="anim-uni-in-up"
                  as="p"
                  animation="inUp"
                  style={{
                    margin: "1.8rem 0 0",
                    maxWidth: "740px",
                    fontFamily: "var(--_font-default)",
                    fontSize: "clamp(1.6rem, 1.45vw, 1.95rem)",
                    lineHeight: 1.55,
                    color: "var(--t-medium)",
                  }}
                >
                  Você escolhe se prefere partir de um modelo pronto da nossa
                  vitrine para ir ao ar mais rápido, ou criar uma estrutura
                  exclusiva do zero.
                </CommonScrollAnimated>
              </div>
            </div>
          </div>
        </div>

        {/* Blocos de Setup (3 colunas) */}
        <div className="mxd-block">
          <div className="mxd-process-points">
            <div className="container-fluid p-0">
              <div className="row g-0">
                {SETUP_OPTIONS.map((option, idx) => (
                  <div
                    key={option.title}
                    className="col-12 col-xl-4 mxd-process-points__item mxd-grid-item d-flex flex-column"
                  >
                    <CommonScrollAnimated
                      className="mxd-process-points__divider top anim-uni-clip-in"
                      as="div"
                      animation="clipIn"
                    />
                    <CommonScrollAnimated
                      className="mxd-process-points__title anim-uni-in-up"
                      as="div"
                      animation="inUp"
                    >
                      <div className="mxd-process-points__icon">
                        <i className={option.iconClass} aria-hidden="true" />
                      </div>
                      <p>{option.title}</p>
                    </CommonScrollAnimated>
                    <div className="mxd-process-points__descr flex-grow-1">
                      <CommonAnimatedText
                        as="p"
                        className="t-medium mxd-split-lines"
                        animation="splitLines"
                      >
                        {option.description}
                      </CommonAnimatedText>
                    </div>
                    <CommonScrollAnimated
                      className="mxd-process-points__time anim-uni-in-up mt-4"
                      as="div"
                      animation="inUp"
                    >
                      <span className="mxd-setup-pricing__label">
                        {option.label}
                      </span>
                      <TrackedWhatsAppLink
                        location={option.trackingLocation}
                        message={option.whatsappMessage}
                        className="btn btn-default-icon btn-default-outline btn-default-fullwidth slide-right"
                      >
                        <TextScramble className="btn-caption mxd-scramble">
                          {`${option.ctaLabel} →`}
                        </TextScramble>
                        <i className="btn-icon" aria-hidden="true">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            version="1.1"
                            viewBox="0 0 18 18"
                          >
                            <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                          </svg>
                        </i>
                      </TrackedWhatsAppLink>
                    </CommonScrollAnimated>
                    {idx === SETUP_OPTIONS.length - 1 ? (
                      <CommonScrollAnimated
                        className="mxd-process-points__divider bottom anim-uni-clip-in"
                        as="div"
                        animation="clipIn"
                      />
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </BlurSection>
  );
}
