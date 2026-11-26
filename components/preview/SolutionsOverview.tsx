"use client";

import { useRef } from "react";
import Image from "next/image";
import BlurSection from "@/components/animations/BlurSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";
import usePerspectiveListAnimation from "@/hooks/usePerspectiveListAnimation";

interface SolutionPillarItem {
  id?: string;
  number: string;
  name: string;
  imageSrc: string;
  imageAlt: string;
  descriptionLead: string;
  descriptionHighlight: string;
  tagsLeft: string[];
  tagsRight: string[];
}

const SOLUTIONS_PILLARS: SolutionPillarItem[] = [
  {
    number: "[01]",
    name: "Sites & Landing Pages",
    imageSrc: "/img/services/pillar-01-sites.webp",
    imageAlt: "MindSite - Sites e Landing Pages de Alta Conversão",
    descriptionLead: "Páginas rápidas e memoráveis projetadas para",
    descriptionHighlight:
      "converter cliques do Google Ads em orçamentos reais.",
    tagsLeft: ["ALTA CONVERSÃO", "SEO & GOOGLE ADS"],
    tagsRight: ["MOBILE-FIRST", "NEXT.JS"],
  },
  {
    number: "[02]",
    name: "Lojas Virtuais (E-commerce)",
    imageSrc: "/img/services/pillar-02-ecommerce.webp",
    imageAlt: "MindSite - Lojas Virtuais e E-commerce",
    descriptionLead:
      "E-commerce completo com checkout transparente via Pix e cartão,",
    descriptionHighlight: "cálculo de frete automático e gestão de pedidos.",
    tagsLeft: ["CHECKOUT PIX & CARTÃO", "FRETE AUTOMÁTICO"],
    tagsRight: ["CATÁLOGO DINÂMICO", "PAINEL DE VENDAS"],
  },
  {
    id: "sistemas",
    number: "[03]",
    name: "Sistemas Web & SaaS",
    imageSrc: "/img/services/pillar-03-saas.webp",
    imageAlt: "MindSite - Sistemas Web, Portais e SaaS",
    descriptionLead: "Portais de clientes, painéis administrativos,",
    descriptionHighlight:
      "dashboards financeiros e plataformas corporativas sob medida.",
    tagsLeft: ["ÁREA LOGADA", "DASHBOARDS"],
    tagsRight: ["BANCO DE DADOS", "ESCALABILIDADE"],
  },
  {
    number: "[04]",
    name: "Aplicativos & Integrações",
    imageSrc: "/img/services/pillar-04-integracoes.webp",
    imageAlt: "MindSite - Aplicativos, Integrações e Automações com IA",
    descriptionLead: "Conectamos sua operação a WhatsApp, ERPs, CRMs,",
    descriptionHighlight:
      "meios de pagamento, assinatura digital e automações com IA.",
    tagsLeft: ["WHATSAPP & CRM", "APIS & WEBHOOKS"],
    tagsRight: ["ASSINATURA DIGITAL", "AUTOMAÇÕES IA"],
  },
];

export default function SolutionsOverview() {
  const itemRefs = useRef<Array<HTMLDivElement | null>>([]);
  const innerRefs = useRef<Array<HTMLDivElement | null>>([]);

  usePerspectiveListAnimation({ itemRefs, innerRefs });

  return (
    <BlurSection
      id="solucoes"
      className="mxd-section padding-top-title padding-bottom-default"
    >
      <div className="mxd-container grid-l-container">
        {/* Block - Section Title v05 Start */}
        <div className="mxd-block">
          <div className="mxd-section-title pre-grid">
            <div className="container-fluid p-0">
              <div className="row g-0">
                <div className="col-12 col-xl-4 mxd-grid-item">
                  <div className="mxd-section-title__data top-number">
                    <CommonScrollAnimated
                      className="mxd-section-title__number anim-uni-in-up"
                      as="div"
                      animation="inUp"
                    >
                      <TextScramble className="title-number mxd-scramble">
                        M/01
                      </TextScramble>
                    </CommonScrollAnimated>
                  </div>
                </div>
                <div className="col-12 col-xl-8 mxd-grid-item">
                  <div className="mxd-section-title__title">
                    <CommonAnimatedText
                      as="h2"
                      className="mxd-split-lines"
                      animation="splitLines"
                    >
                      Do site institucional ao sistema completo de gestão.
                    </CommonAnimatedText>
                  </div>
                  <CommonScrollAnimated
                    className="anim-uni-in-up"
                    as="p"
                    animation="inUp"
                    style={{
                      marginTop: "1.8rem",
                      marginBottom: 0,
                      maxWidth: "620px",
                      fontFamily: "var(--_font-default)",
                      fontSize: "1.6rem",
                      lineHeight: 1.55,
                      color: "var(--t-medium)",
                    }}
                  >
                    Escolha um modelo pronto da nossa vitrine ou desenvolva uma
                    solução 100% exclusiva.
                  </CommonScrollAnimated>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Block - Section Title v05 End */}

        {/* Block - Capabilities Perspective List Start */}
        <div className="mxd-block">
          <div className="mxd-cpb-list mxd-perspective-list">
            {SOLUTIONS_PILLARS.map((item, index) => (
              <div
                key={`${item.number}-${item.name}`}
                id={item.id}
                className="mxd-cpb-list__item mxd-perspective-list__item"
                ref={(element) => {
                  itemRefs.current[index] = element;
                }}
              >
                <div className="mxd-cpb-list__divider top" />
                <div
                  className="mxd-cpb-list__inner mxd-perspective-list__inner"
                  ref={(element) => {
                    innerRefs.current[index] = element;
                  }}
                >
                  <div className="container-fluid p-0">
                    <div className="row g-0">
                      <div className="col-12 col-xl-4 mxd-grid-item mxd-cpb-list__title">
                        <div className="mxd-cpb-list__number">
                          <span className="meta-tag">{item.number}</span>
                        </div>
                        <p className="mxd-cpb-list__name">{item.name}</p>
                      </div>
                      <div className="col-12 col-md-6 col-xl-4 mxd-grid-item mxd-cpb-list__image">
                        <Image
                          alt={item.imageAlt}
                          src={item.imageSrc}
                          width={1200}
                          height={980}
                          style={{
                            width: "100%",
                            height: "100%",
                            aspectRatio: "1200 / 980",
                            objectFit: "cover",
                            objectPosition: "center",
                          }}
                        />
                      </div>
                      <div className="col-12 col-md-6 col-xl-4 mxd-cpb-list__data">
                        <div className="mxd-cpb-list__descr mxd-grid-item">
                          <p className="t-large t-bold">
                            {item.descriptionLead}{" "}
                            <span>{item.descriptionHighlight}</span>
                          </p>
                        </div>
                        <div className="mxd-cpb-list__tags">
                          <div className="container-fluid p-0">
                            <div className="row g-0">
                              <div className="col-6 mxd-grid-item mxd-cpb-list__meta">
                                {item.tagsLeft.map((tag) => (
                                  <TextScramble
                                    key={`${item.number}-left-${tag}`}
                                    className="meta-tag mxd-scramble"
                                  >
                                    {tag}
                                  </TextScramble>
                                ))}
                              </div>
                              <div className="col-6 mxd-grid-item mxd-cpb-list__meta">
                                {item.tagsRight.map((tag) => (
                                  <TextScramble
                                    key={`${item.number}-right-${tag}`}
                                    className="meta-tag mxd-scramble"
                                  >
                                    {tag}
                                  </TextScramble>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mxd-cpb-list__divider bottom" />
              </div>
            ))}
          </div>
        </div>
        {/* Block - Capabilities Perspective List End */}
      </div>
    </BlurSection>
  );
}
