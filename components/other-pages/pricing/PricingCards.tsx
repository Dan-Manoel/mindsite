"use client";

import CommonLoadAnimation, {
  CommonLoadFade,
} from "@/components/animations/CommonLoadAnimation";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import {
  CommonScrollAnimated,
  CommonCardBatchAnimated,
} from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";

interface SustainabilityPlan {
  id: string;
  name: string;
  featured?: boolean;
  badge?: string;
  priceAmount?: string;
  priceLabel?: string;
  caption: string;
  description: string;
  ctaLabel: string;
  trackingLocation: string;
  whatsappMessage: string;
  blurFilterId: string;
}

const SUSTAINABILITY_PLANS: SustainabilityPlan[] = [
  {
    id: "essencial",
    name: "Essencial",
    priceAmount: "100",
    caption: "PLANO MENSAL",
    description:
      "Ideal para sites one-page, portfólios e vitrines simples. Inclui hospedagem de alta velocidade na nuvem, 5 caixas de e-mail corporativo e 5 chamados básicos mensais para ajustes de textos, imagens e links.",
    ctaLabel: "Contratar Essencial ↗",
    trackingLocation: "pricing_plan_essencial",
    whatsappMessage:
      "Olá, quero saber mais sobre o plano de sustentação Essencial (R$ 100/mês).",
    blurFilterId: "pricing-blur-1",
  },
  {
    id: "desenvolvimento",
    name: "Desenvolvimento",
    featured: true,
    badge: "[ MAIS ESCOLHIDO ]",
    priceAmount: "300",
    caption: "PLANO MENSAL",
    description:
      "Ideal para lojas virtuais (e-commerce), portais dinâmicos e sites em crescimento. Inclui hospedagem avançada com banco de dados dedicado, 15 caixas de e-mail corporativo, 10 chamados básicos + 2 intermediários por mês e acesso ao Portal do Cliente.",
    ctaLabel: "Escolher Desenvolvimento ↗",
    trackingLocation: "pricing_plan_desenvolvimento",
    whatsappMessage:
      "Olá, quero saber mais sobre o plano de sustentação Desenvolvimento (R$ 300/mês).",
    blurFilterId: "pricing-blur-2",
  },
  {
    id: "avancado",
    name: "Avançado",
    priceLabel: "Sob Consulta",
    caption: "PLANO PERSONALIZADO",
    description:
      "Estruturado para sistemas SaaS sob medida, alto volume de acessos simultâneos e operações críticas. Inclui infraestrutura dedicada, 30+ caixas de e-mail corporativo e suporte técnico prioritário com SLA para evoluções contínuas.",
    ctaLabel: "Consultar Plano Avançado ↗",
    trackingLocation: "pricing_plan_avancado",
    whatsappMessage:
      "Olá, gostaria de consultar o plano de sustentação Avançado para meu projeto.",
    blurFilterId: "pricing-blur-3",
  },
];

export default function PricingCards() {
  return (
    <CommonLoadAnimation>
      <div className="mxd-container grid-l-container mxd-pricing-stage-two">
        {/* Cabeçalho da Etapa 02 */}
        <div className="mxd-block" style={{ marginBottom: "5rem" }}>
          <div className="mxd-section-title">
            <div className="container-fluid p-0">
              <div className="row g-0">
                <div className="col-12 mxd-grid-item">
                  <CommonScrollAnimated
                    className="anim-uni-in-up"
                    as="div"
                    animation="inUp"
                  >
                    <span className="mxd-pricing-eyebrow">
                      [ ETAPA 02 — SUSTENTAÇÃO MENSAL · HOSPEDAGEM, E-MAILS
                      &amp; SUPORTE ]
                    </span>
                  </CommonScrollAnimated>
                </div>

                {/* Coluna Esquerda: Título */}
                <div className="col-12 col-xl-6 mxd-grid-item">
                  <CommonScrollAnimated
                    className="anim-uni-in-up"
                    as="div"
                    animation="inUp"
                  >
                    <CommonAnimatedText
                      as="h2"
                      className="mxd-split-lines mxd-pricing-stage-two__title"
                      animation="splitLines"
                    >
                      Sustentação de Infraestrutura
                    </CommonAnimatedText>
                  </CommonScrollAnimated>
                </div>

                {/* Coluna Direita: Texto Explicativo */}
                <div className="col-12 col-xl-6 mxd-grid-item d-flex align-items-center">
                  <CommonScrollAnimated
                    className="anim-uni-in-up"
                    as="div"
                    animation="inUp"
                  >
                    <p className="mxd-pricing-stage-two__subtitle">
                      Depois que o projeto vai ao ar, nós cuidamos de tudo para
                      você não se preocupar com servidor, domínio ou manutenção.
                      Escolha o plano ideal para o porte da sua operação.
                    </p>
                  </CommonScrollAnimated>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Block - Pricing Cards Start */}
        <div className="mxd-block">
          <CommonLoadFade index={0}>
            <div className="mxd-pricing-table loading-fade">
              <div className="container-fluid p-0">
                <div className="row g-0">
                  {SUSTAINABILITY_PLANS.map((plan) => (
                    <CommonCardBatchAnimated
                      key={plan.id}
                      className="col-12 col-xl-4 mxd-pricing-table__item mxd-grid-item animate-card-3"
                      as="div"
                      columns={3}
                    >
                      <div
                        className={`mxd-pricing-table__inner${
                          plan.featured
                            ? " mxd-pricing-table__inner--featured"
                            : ""
                        }`}
                      >
                        {plan.badge ? (
                          <div className="mxd-pricing-featured-badge">
                            {plan.badge}
                          </div>
                        ) : null}

                        <div className="mxd-pricing-table__bg">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width={200}
                            height={200}
                            viewBox="0 0 200 200"
                          >
                            <g filter={`url(#${plan.blurFilterId})`}>
                              <path
                                fill="var(--highlight)"
                                d="M200,200c0,55.2-44.8,100-100,100S0,255.2,0,200s44.8-100,100-100,100,44.8,100,100Z"
                              />
                            </g>
                            <defs>
                              <filter
                                id={plan.blurFilterId}
                                x={0}
                                y={0}
                                width={3000}
                                height={5000}
                                filterUnits="userSpaceOnUse"
                                colorInterpolationFilters="sRGB"
                              >
                                <feFlood
                                  floodOpacity={0}
                                  result="BackgroundImageFix"
                                />
                                <feBlend
                                  mode="normal"
                                  in="SourceGraphic"
                                  in2="BackgroundImageFix"
                                  result="shape"
                                />
                                <feGaussianBlur
                                  stdDeviation={60}
                                  result="effect1_foregroundBlur"
                                />
                              </filter>
                            </defs>
                          </svg>
                        </div>

                        <div className="mxd-pricing-table__data">
                          <div className="pricing-data__header">
                            <CommonScrollAnimated
                              className="pricing-header__title anim-uni-in-up"
                              as="p"
                              animation="inUp"
                            >
                              {plan.name}
                            </CommonScrollAnimated>
                          </div>

                          <div className="pricing-data__info">
                            <div className="pricing-data__price">
                              {plan.priceAmount ? (
                                <CommonScrollAnimated
                                  className="pricing-data__num anim-uni-in-up"
                                  as="div"
                                  animation="inUp"
                                >
                                  <span className="pricing-data__currency">
                                    R$
                                  </span>
                                  <span className="pricing-data__amount">
                                    {plan.priceAmount}
                                  </span>
                                  <span className="pricing-data__period">
                                    /mês
                                  </span>
                                </CommonScrollAnimated>
                              ) : (
                                <CommonScrollAnimated
                                  className="pricing-data__custom-price anim-uni-in-up"
                                  as="div"
                                  animation="inUp"
                                >
                                  {plan.priceLabel}
                                </CommonScrollAnimated>
                              )}
                              <CommonScrollAnimated
                                className="pricing-data__caption t-small t-muted t-140 anim-uni-in-up mxd-pricing-plan-caption"
                                as="p"
                                animation="inUp"
                              >
                                {plan.caption}
                              </CommonScrollAnimated>
                            </div>
                          </div>
                        </div>

                        <div className="mxd-pricing-table__plan mxd-pricing-card__plan-wrap">
                          <div className="pricing-plan__list pt-4">
                            <CommonScrollAnimated
                              className="anim-uni-in-up t-medium mxd-pricing-card__descr"
                              as="p"
                              animation="inUp"
                            >
                              {plan.description}
                            </CommonScrollAnimated>
                          </div>

                          <div className="mxd-pricing-card__cta-wrap">
                            <TrackedWhatsAppLink
                              location={plan.trackingLocation}
                              message={plan.whatsappMessage}
                              className={`mxd-pricing-card__cta${
                                plan.featured
                                  ? " mxd-pricing-card__cta--featured"
                                  : ""
                              }`}
                            >
                              <TextScramble className="mxd-scramble">
                                {plan.ctaLabel}
                              </TextScramble>
                            </TrackedWhatsAppLink>
                          </div>
                        </div>
                      </div>
                    </CommonCardBatchAnimated>
                  ))}
                </div>
              </div>
            </div>
          </CommonLoadFade>

          {/* Rodapé da tabela com o dicionário de SLAs */}
          <div
            className="mxd-pricing-tooltip"
            style={{ marginTop: "3rem", textAlign: "center", opacity: 0.78 }}
          >
            <p className="t-small">
              <strong>Nota sobre manutenção mensal:</strong> Os SLAs de suporte
              cobrem desde ajustes rápidos de conteúdo até evoluções de
              interface e banco de dados, variando conforme a categoria do
              plano.
            </p>
          </div>
        </div>
        {/* Block - Pricing Cards End */}
      </div>
    </CommonLoadAnimation>
  );
}
