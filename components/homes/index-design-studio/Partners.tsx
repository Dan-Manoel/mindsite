import Link from "next/link";
import BlurSection from "@/components/animations/BlurSection";
import { CommonCardBatchAnimated } from "@/components/animations/CommonScrollAnimated";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";

const partnerRows = [
  [
    {
      name: "Casa Brava",
      description:
        "Direção criativa e experiência web editorial para portfólio de arquitetura contemporânea.",
    },
    {
      name: "Lume Editorial",
      description:
        "Sistema tipográfico, catálogo digital e identidade visual para editora de arte e design.",
    },
    {
      name: "Vereda Botânica",
      description:
        "Embalagens autorais, direção fotográfica e vitrine digital de perfumaria natural.",
    },
  ],
  [
    {
      name: "Galeria Onda",
      description:
        "Plataforma expositiva interativa, motion design e curadoria visual para espaço cultural.",
    },
    {
      name: "Ateliê Terracota",
      description:
        "Rebranding completo, guia visual e presença digital para mobiliário e cerâmica autoral.",
    },
    {
      name: "Sola Roasters",
      description:
        "Identidade de marca, embalagens especiais e experiência e-commerce de cafés de origem.",
    },
  ],
  [
    {
      name: "Kubo Interiores",
      description:
        "Direção de arte 3D, catálogo interativo e arquitetura web mobile-first de alto padrão.",
    },
    {
      name: "Nó Studio",
      description:
        "Lookbook digital interativo, produção visual e posicionamento para moda contemporânea.",
    },
    {
      name: "Faro Acústica",
      description:
        "Identidade minimalista e plataforma institucional para estúdio de engenharia de som.",
    },
  ],
];

export default function Partners() {
  return (
    <>
      <BlurSection className="mxd-section padding-top-title padding-bottom-tag-m">
        <div className="mxd-container grid-l-container">
          {/* Block - Section Title v01 & Partners/Clients Start */}
          <div className="mxd-block">
            <div className="container-fluid p-0">
              <div className="row g-0">
                {/* title part */}
                <div className="col-12 col-xl-4 mxd-grid-item">
                  <div className="mxd-section-title pre-grid-xl-mobile">
                    <div className="container-fluid p-0">
                      <div className="row g-0">
                        <div className="col-12">
                          <div className="mxd-section-title__title">
                            <CommonAnimatedText
                              as="h2"
                              className="reveal-type"
                              animation="revealType"
                            >
                              Clientes
                            </CommonAnimatedText>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* clients part */}
                <div className="col-12 col-xl-8">
                  <div className="mxd-clients">
                    {partnerRows.map((row, rowIndex) => (
                      <div key={rowIndex} className="mxd-clients__row">
                        <div className="container-fluid p-0">
                          <div className="row g-0">
                            {row.map((partner) => (
                              <CommonCardBatchAnimated
                                key={partner.name}
                                className="col-12 col-lg-4 mxd-clients__item mxd-grid-item animate-card-3"
                                as="div"
                                columns={3}
                              >
                                <div className="mxd-clients__logo">
                                  <Link
                                    href="/works-grid"
                                    className="t-bold t-large"
                                    style={{ letterSpacing: "-0.02em" }}
                                  >
                                    {partner.name}
                                  </Link>
                                </div>
                                <div className="mxd-clients__descr">
                                  <p className="t-medium">
                                    {partner.description}
                                  </p>
                                </div>
                              </CommonCardBatchAnimated>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Block - Section Title v01 & Partners/Clients End */}
        </div>
      </BlurSection>
    </>
  );
}
