"use client";
import Link from "next/link";
import Image from "next/image";
import CommonLandingStack, {
  CommonLandingStackCard,
  CommonLandingStackImage,
  CommonLandingStackWrapper,
} from "@/components/animations/CommonLandingStack";
import TextScramble from "@/components/animations/TextScramble";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
export default function ContentPagesStack() {
  return (
    <>
      <div className="mxd-section">
        <div className="mxd-container fullwidth-container">
          {/* Block - Content Pages Stack Start */}
          <div className="mxd-block">
            <CommonLandingStack className="mxd-demo-stack">
              {/* single card */}
              <CommonLandingStackCard index={0}>
                <div className="mxd-demo-stack__card">
                  <CommonLandingStackWrapper index={0}>
                    <div className="demo-card__wrapper">
                      <div className="container-fluid p-0 fullheight">
                        <div className="row d-flex flex-column flex-xl-row g-0 fullheight">
                          {/* content */}
                          <div className="col-12 col-xl-5 z-1 fullheight-desktop">
                            <div className="mxd-container grid-l-container fullheight-desktop">
                              <div className="demo-card__content mxd-grid-item fullheight-desktop">
                                <div className="demo-card__info">
                                  <CommonScrollAnimated
                                    className="demo-card__subtitle anim-uni-in-up"
                                    as="div"
                                    animation="inUp"
                                  >
                                    <TextScramble className="mxd-scramble">
                                      01 / Autoridade & Google
                                    </TextScramble>
                                  </CommonScrollAnimated>
                                  <div className="demo-card__title">
                                    <Link
                                      className="active-cursor-accent"
                                      data-cursor-text="Ver Mais"
                                      href={`/blog-creative`}
                                      target="_blank"
                                    >
                                      <p>Estruturas de Blog & SEO</p>
                                    </Link>
                                  </div>
                                  <div className="demo-card__tags">
                                    <div className="tags-column">
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Posicionamento Google
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Artigos & Conteúdo
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Carregamento Rápido
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Busca Orgânica
                                      </TextScramble>
                                    </div>
                                    <div className="tags-column">
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Painel de Publicação
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Leitura Fluida
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Compartilhamento
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Mais Visitas
                                      </TextScramble>
                                    </div>
                                  </div>
                                </div>
                                <p className="t-extra t-bold t-120 demo-card__descr">
                                  Atraia clientes que já estão procurando pelo seu serviço no Google.{" "}
                                  <span>
                                    Estrutura de conteúdo otimizada para posicionar sua empresa nas primeiras buscas e gerar autoridade contínua.
                                  </span>
                                </p>
                              </div>
                            </div>
                          </div>
                          {/* image */}
                          <div className="col-12 col-xl-7 z-0 flex-grow-1 fullheight-desktop">
                            <CommonLandingStackImage index={0}>
                              <div className="demo-card__image fullheight">
                                <Image
                                  className="img-01"
                                  alt="MINDSITE Template Sample Image"
                                  src="/img/demo/01_pages-img.webp"
                                  width={1400}
                                  height={1236}
                                />
                              </div>
                            </CommonLandingStackImage>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CommonLandingStackWrapper>
                </div>
              </CommonLandingStackCard>
              {/* single card */}
              <CommonLandingStackCard index={1}>
                <div className="mxd-demo-stack__card">
                  <CommonLandingStackWrapper index={1}>
                    <div className="demo-card__wrapper">
                      <div className="container-fluid p-0 fullheight">
                        <div className="row g-0 g-0 d-flex flex-column-reverse flex-xl-row fullheight">
                          {/* image */}
                          <div className="col-12 col-xl-7 flex-grow-1 fullheight-desktop">
                            <CommonLandingStackImage index={1}>
                              <div className="demo-card__image fullheight">
                                <Image
                                  className="img-02"
                                  alt="MINDSITE Template Sample Image"
                                  src="/img/demo/02_pages-img.webp"
                                  width={1400}
                                  height={1183}
                                />
                              </div>
                            </CommonLandingStackImage>
                          </div>
                          {/* content */}
                          <div className="col-12 col-xl-5 fullheight-desktop">
                            <div className="mxd-container grid-l-container fullheight-desktop">
                              <div className="demo-card__content mxd-grid-item fullheight-desktop">
                                <div className="demo-card__info">
                                  <CommonScrollAnimated
                                    className="demo-card__subtitle anim-uni-in-up"
                                    as="div"
                                    animation="inUp"
                                  >
                                    <TextScramble className="mxd-scramble">
                                      02 / Portfólio & Conversão
                                    </TextScramble>
                                  </CommonScrollAnimated>
                                  <div className="demo-card__title">
                                    <Link
                                      className="active-cursor-accent"
                                      data-cursor-text="Ver Mais"
                                      href={`/works-default`}
                                      target="_blank"
                                    >
                                      <p>Vitrines de Alto Impacto</p>
                                    </Link>
                                  </div>
                                  <div className="demo-card__tags">
                                    <div className="tags-column">
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Apresentação Premium
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Fotos & Vídeos
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Navegação Fluida
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Foco em Vendas
                                      </TextScramble>
                                    </div>
                                    <div className="tags-column">
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Catálogo Interativo
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Design Responsivo
                                      </TextScramble>
                                      <TextScramble className="tag tag-s-mobile mxd-scramble">
                                        Contato Rápido
                                      </TextScramble>
                                    </div>
                                  </div>
                                </div>
                                <p className="t-extra t-bold t-120 demo-card__descr">
                                  Apresente seus serviços, produtos ou projetos com acabamento visual de alto padrão{" "}
                                  <span>
                                    para transmitir confiança imediata e facilitar o pedido de orçamento pelo visitante.
                                  </span>
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CommonLandingStackWrapper>
                </div>
              </CommonLandingStackCard>
            </CommonLandingStack>
          </div>
          {/* Block - Content Pages Stack End */}
        </div>
      </div>
    </>
  );
}
