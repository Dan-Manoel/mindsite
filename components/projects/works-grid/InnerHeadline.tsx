"use client";

import BlurSection from "@/components/animations/BlurSection";
import Link from "next/link";
import CommonLoadAnimation, {
  CommonLoadFade,
  CommonLoadItem,
} from "@/components/animations/CommonLoadAnimation";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import TextScramble from "@/components/animations/TextScramble";

export default function InnerHeadline() {
  return (
    <CommonLoadAnimation>
      <>
        <BlurSection className="mxd-section mxd-works-headline">
          <div className="mxd-container grid-l-container">
            {/* Bloco - Cabeçalho Interno do Portfólio de Clientes */}
            <div className="mxd-block loading-wrap">
              <div className="inner-headline mxd-works-headline__inner">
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
                      <div className="mxd-works-headline__grid">
                        <div className="container-fluid p-0">
                          <div className="row g-0 align-items-end">
                            <div className="col-12 col-xl-8 mxd-grid-item mxd-works-headline__main">
                              <CommonLoadItem index={0}>
                                <span className="loading-item mxd-works-headline__eyebrow">
                                  [ PORTFÓLIO DE CLIENTES REAIS ]
                                </span>
                              </CommonLoadItem>
                              <div className="mxd-works-headline__title">
                                <CommonAnimatedText
                                  as="h1"
                                  className="loading-split mxd-works-headline__h1"
                                  animation="splitLinesLoad"
                                >
                                  Projetos em produção.
                                </CommonAnimatedText>
                              </div>
                              <CommonLoadItem index={1}>
                                <p className="loading-item mxd-works-headline__subtitle">
                                  Sites, e-commerces e sistemas reais
                                  desenvolvidos pela MindSite para empresas que
                                  precisavam crescer com presença digital
                                  profissional.
                                </p>
                              </CommonLoadItem>
                            </div>
                            <div className="col-12 col-xl-4 mxd-grid-item mxd-works-headline__aside">
                              <div className="mxd-works-headline__tags">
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
