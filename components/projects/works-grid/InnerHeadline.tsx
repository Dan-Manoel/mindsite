"use client";

import BlurSection from "@/components/animations/BlurSection";
import Link from "next/link";
import CommonLoadAnimation, {
  CommonLoadFade,
  CommonLoadItem,
} from "@/components/animations/CommonLoadAnimation";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import TextScramble from "@/components/animations/TextScramble";
import { clientProjects } from "@/data/clientProjects";

export default function InnerHeadline() {
  return (
    <CommonLoadAnimation>
      <>
        <BlurSection className="mxd-section">
          <div className="mxd-container grid-l-container">
            {/* Bloco - Cabeçalho Interno do Portfólio de Clientes */}
            <div className="mxd-block loading-wrap">
              <div className="inner-headline margin-bottom-subtitle">
                <div className="container-fluid p-0">
                  <div className="row g-0">
                    <div className="col-12 mxd-grid-item">
                      {/* Breadcrumbs */}
                      <CommonLoadFade index={0}>
                        <div className="inner-headline__breadcrumbs">
                          <div className="breadcrumbs__nav">
                            <span>
                              <Link href={`/`}>
                                <TextScramble className="mxd-scramble">
                                  Início
                                </TextScramble>
                              </Link>
                            </span>
                            <span className="current-item">
                              Projetos de Clientes
                            </span>
                          </div>
                        </div>
                      </CommonLoadFade>
                    </div>
                    <div className="col-12">
                      {/* Conteúdo principal */}
                      <div className="inner-headline__content has-large-title">
                        <div className="container-fluid p-0">
                          <div className="row g-0">
                            <div className="col-12 col-xl-9 mxd-grid-item">
                              <CommonLoadItem index={0}>
                                <span
                                  className="loading-item"
                                  style={{
                                    display: "inline-block",
                                    fontFamily: "var(--_font-accent)",
                                    fontSize: "1.25rem",
                                    fontWeight: 700,
                                    textTransform: "uppercase",
                                    letterSpacing: "0.12rem",
                                    color: "var(--accent)",
                                    marginBottom: "1.4rem",
                                  }}
                                >
                                  [ PORTFÓLIO DE CLIENTES REAIS ]
                                </span>
                              </CommonLoadItem>
                              <div className="inner-headline__title pre-subtitle-large">
                                <CommonAnimatedText
                                  as="h1"
                                  className="large loading-split"
                                  animation="splitLinesLoad"
                                >
                                  Projetos em produção.
                                  <sup>({clientProjects.length})</sup>
                                </CommonAnimatedText>
                              </div>
                              <CommonLoadItem index={1}>
                                <div className="inner-headline__subtitle loading-item">
                                  <p
                                    style={{
                                      maxWidth: "760px",
                                      fontSize: "clamp(1.8rem, 2.2vw, 2.6rem)",
                                      lineHeight: 1.4,
                                      fontWeight: 500,
                                    }}
                                  >
                                    Sites, e-commerces e sistemas reais
                                    desenvolvidos pela MindSite para empresas
                                    que precisavam crescer com presença digital
                                    profissional.
                                  </p>
                                </div>
                              </CommonLoadItem>
                            </div>
                            <div className="col-12 col-xl-3 mxd-grid-item">
                              <div className="inner-headline__tags align-end-desktop tags-large-subtitle">
                                <CommonLoadItem index={2}>
                                  <TextScramble className="tag tag-m meta-tag mxd-scramble loading-item">
                                    Sites Institucionais
                                  </TextScramble>
                                </CommonLoadItem>
                                <CommonLoadItem index={3}>
                                  <TextScramble className="tag tag-m meta-tag mxd-scramble loading-item">
                                    E-commerce
                                  </TextScramble>
                                </CommonLoadItem>
                                <CommonLoadItem index={4}>
                                  <TextScramble className="tag tag-m meta-tag mxd-scramble loading-item">
                                    Sistemas Web &amp; SaaS
                                  </TextScramble>
                                </CommonLoadItem>
                                <CommonLoadItem index={5}>
                                  <TextScramble className="tag tag-m meta-tag mxd-scramble loading-item">
                                    Google Ads &amp; SEO
                                  </TextScramble>
                                </CommonLoadItem>
                                <CommonLoadItem index={6}>
                                  <TextScramble className="tag tag-m meta-tag mxd-scramble loading-item">
                                    Mobile-First
                                  </TextScramble>
                                </CommonLoadItem>
                                <CommonLoadItem index={7}>
                                  <TextScramble className="tag tag-m meta-tag mxd-scramble loading-item">
                                    Alta Performance
                                  </TextScramble>
                                </CommonLoadItem>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Bloco - Fim do Cabeçalho Interno */}
          </div>
        </BlurSection>
      </>
    </CommonLoadAnimation>
  );
}
