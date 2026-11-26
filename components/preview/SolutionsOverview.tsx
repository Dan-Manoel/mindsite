"use client";

import BlurSection from "@/components/animations/BlurSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import {
  CommonCardBatchAnimated,
  CommonScrollAnimated,
} from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";

const SOLUTIONS_PILLARS = [
  {
    id: "sites-landing-pages",
    number: "01",
    category: "01 / Presença & Tráfego",
    title: "Sites & Landing Pages",
    iconClass: "ph-thin ph-browsers",
    description:
      "Páginas rápidas focadas em gerar orçamentos no Google Ads e passar autoridade imediata para sua marca.",
    tags: ["Alta Conversão", "SEO & Google Ads", "Design Responsivo"],
  },
  {
    id: "lojas-virtuais",
    number: "02",
    category: "02 / Vendas Online",
    title: "Lojas Virtuais (E-commerce)",
    iconClass: "ph-thin ph-shopping-cart-simple",
    description:
      "E-commerce completo com checkout transparente (Pix e cartão), cálculo de frete e painel de gestão de pedidos.",
    tags: ["Checkout Pix & Cartão", "Catálogo & Frete", "Gestão de Pedidos"],
  },
  {
    id: "sistemas",
    number: "03",
    category: "03 / Operação & Escala",
    title: "Sistemas Web & SaaS",
    iconClass: "ph-thin ph-cpu",
    description:
      "Portais de clientes, painéis administrativos, dashboards financeiros e sistemas corporativos sob medida.",
    tags: ["Área Logada", "Dashboards", "Banco de Dados"],
  },
  {
    id: "aplicativos-integracoes",
    number: "04",
    category: "04 / Automação & IA",
    title: "Aplicativos & Integrações",
    iconClass: "ph-thin ph-plugs-connected",
    description:
      "Conexão com WhatsApp, ERPs, CRMs, meios de pagamento, assinatura digital e automações com Inteligência Artificial.",
    tags: ["WhatsApp & CRM", "APIs & Webhooks", "Automações IA"],
  },
] as const;

export default function SolutionsOverview() {
  return (
    <BlurSection id="solucoes" className="mxd-section padding-top-title">
      <div className="mxd-container grid-l-container">
        {/* Cabeçalho da Seção */}
        <div className="mxd-block">
          <div className="mxd-section-title pre-grid">
            <div className="container-fluid p-0">
              <div className="row g-0 align-items-end">
                <div className="col-12 col-xl-7 mxd-grid-item">
                  <CommonScrollAnimated
                    className="anim-uni-in-up"
                    as="div"
                    animation="inUp"
                  >
                    <span
                      style={{
                        display: "inline-block",
                        fontFamily: "var(--_font-accent)",
                        fontSize: "1.2rem",
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.12rem",
                        color: "var(--accent)",
                        marginBottom: "1.2rem",
                      }}
                    >
                      [ O QUE CONSTRUÍMOS ]
                    </span>
                  </CommonScrollAnimated>
                  <div className="mxd-section-title__title">
                    <CommonAnimatedText
                      as="h2"
                      className="mxd-split-lines"
                      animation="splitLines"
                    >
                      Do site institucional ao sistema completo de gestão.
                    </CommonAnimatedText>
                  </div>
                </div>
                <div className="col-12 col-xl-5 mxd-grid-item">
                  <div className="mxd-section-title__data">
                    <div className="mxd-section-title__caption">
                      <CommonAnimatedText
                        as="p"
                        className="t-bold t-large mxd-split-lines"
                        animation="splitLines"
                      >
                        Escolha um modelo pronto da nossa vitrine para ir ao ar
                        mais rápido,{" "}
                        <span>
                          ou desenvolva um projeto 100% exclusivo sob medida
                          para a sua operação.
                        </span>
                      </CommonAnimatedText>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Grid Responsivo de 4 Pilares */}
        <div className="mxd-block">
          <div className="container-fluid p-0">
            <div className="row g-0">
              {SOLUTIONS_PILLARS.map((pillar) => (
                <CommonCardBatchAnimated
                  key={pillar.id}
                  id={pillar.id}
                  className="col-12 col-md-6 col-xl-3 mxd-grid-item animate-card-4"
                  as="div"
                  columns={4}
                  style={{ display: "flex", marginBottom: "2.4rem" }}
                >
                  <div
                    style={{
                      backgroundColor: "var(--base-tint)",
                      border: "1px solid var(--st-medium)",
                      borderRadius: "0.4rem",
                      padding: "3.2rem 2.8rem",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      width: "100%",
                      minHeight: "340px",
                      transition: "border-color 0.25s ease",
                    }}
                  >
                    <div>
                      {/* Topo do Card: Número + Ícone */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginBottom: "2.4rem",
                          paddingBottom: "1.6rem",
                          borderBottom: "1px solid var(--st-medium)",
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "var(--_font-accent)",
                            fontSize: "1.2rem",
                            fontWeight: 700,
                            textTransform: "uppercase",
                            letterSpacing: "0.08rem",
                            color: "var(--accent)",
                          }}
                        >
                          <TextScramble className="mxd-scramble">
                            {pillar.category}
                          </TextScramble>
                        </span>
                        <i
                          className={pillar.iconClass}
                          style={{
                            fontSize: "3.2rem",
                            color: "var(--t-bright)",
                            lineHeight: 1,
                          }}
                          aria-hidden="true"
                        />
                      </div>

                      {/* Título do Pilar */}
                      <h3
                        style={{
                          fontFamily: "var(--_font-default)",
                          fontSize: "2.2rem",
                          fontWeight: 700,
                          color: "var(--t-bright)",
                          lineHeight: 1.25,
                          margin: "0 0 1.4rem 0",
                          letterSpacing: "-0.02em",
                        }}
                      >
                        {pillar.title}
                      </h3>

                      {/* Descrição Comercial */}
                      <p
                        style={{
                          fontFamily: "var(--_font-default)",
                          fontSize: "1.45rem",
                          color: "var(--t-medium)",
                          lineHeight: 1.6,
                          margin: 0,
                        }}
                      >
                        {pillar.description}
                      </p>
                    </div>

                    {/* Tags de Recursos na Base */}
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "0.6rem",
                        marginTop: "2.4rem",
                      }}
                    >
                      {pillar.tags.map((tag) => (
                        <span
                          key={tag}
                          className="tag tag-s tag-medium"
                          style={{
                            fontFamily: "var(--_font-accent)",
                            fontSize: "1.05rem",
                            textTransform: "uppercase",
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </CommonCardBatchAnimated>
              ))}
            </div>
          </div>
        </div>
      </div>
    </BlurSection>
  );
}
