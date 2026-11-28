import Link from "next/link";
import BlurSection from "@/components/animations/BlurSection";
import Image from "next/image";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";

export default function TestimonialsSticky() {
  return (
    <>
      <BlurSection className="mxd-section padding-top-title">
        <div className="mxd-container grid-l-container">
          {/* Block - Testimonials Sticky Start */}
          <div className="mxd-testimonials-sticky">
            <div className="mxd-testimonials-sticky__static">
              <div className="mxd-testimonials-sticky__title">
                {/* Block - Section Title Standalone Start */}
                <div className="mxd-block">
                  <div className="mxd-section-title">
                    <div className="container-fluid p-0">
                      <div className="row g-0 d-flex justify-content-center">
                        <div className="col-12 mxd-grid-item">
                          <div className="mxd-section-title__title centered">
                            <CommonAnimatedText
                              as="h2"
                              className="reveal-type"
                              animation="revealType"
                            >
                              O que dizem
                              <br />
                              nossos clientes
                            </CommonAnimatedText>
                          </div>
                          <CommonScrollAnimated
                            className="mxd-section-title__image centered anim-uni-in-up"
                            as="div"
                            animation="inUp"
                          >
                            <p className="t-small t-muted">
                              4.9 / 5.0 · Avaliação média em projetos de marca e campanhas
                            </p>
                          </CommonScrollAnimated>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Block - Section Title Standalone End */}
              </div>
            </div>
            <div className="mxd-testimonials-sticky__scroll">
              {/* Block - Testimonials Cards Start */}
              <div className="mxd-block">
                <div className="mxd-testimonials-sticky__cards">
                  <div className="mxd-testimonials-sticky__row">
                    <div className="container-fluid p-0">
                      <div className="row g-0">
                        <div className="col-12 col-xl-7 mxd-grid-item mxd-testimonials-sticky__column margin-bottom-mobile">
                          {/* testimonial card */}
                          <div className="mxd-testimonials-card">
                            <div className="mxd-testimonials-card__controls">
                              <div className="mxd-testimonials-card__quote">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  version="1.1"
                                  viewBox="0 0 4.4 3.3"
                                >
                                  <path d="M1.1,1.1v2.2H0V1.1h1.1ZM1.1,1.1V0h1.1v1.1h-1.1ZM3.3,1.1v2.2h-1.1V1.1h1.1ZM4.4,0v1.1h-1.1V0h1.1Z" />
                                </svg>
                              </div>
                              <div className="mxd-testimonials-card__btngroup">
                                <Link
                                  className="btn btn-line-icon btn-line-icon-small btn-line-default slide-right"
                                  href="/works-grid"
                                >
                                  <TextScramble className="btn-caption mxd-scramble">
                                    Ver Projeto
                                  </TextScramble>
                                  <i>
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      version="1.1"
                                      viewBox="0 0 18 18"
                                    >
                                      <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                                    </svg>
                                  </i>
                                </Link>
                              </div>
                            </div>
                            <div className="mxd-testimonials-card__content">
                              <p className="mxd-testimonials-card__descr">
                                A Norte Criativo reposicionou toda a nossa identidade visual{" "}
                                <span>
                                  com direção de arte impecável e clareza estratégica.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Mariana Azevedo"
                                  src="/img/avatars/300x300_ava-01.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Mariana Azevedo
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  Diretora de Marketing,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      Grupo Solaris
                                    </TextScramble>
                                  </Link>
                                </p>
                              </div>
                            </div>
                          </div>
                          {/* image card */}
                          <div className="mxd-testimonials-image justify-end has-padding-top">
                            <CommonScrollAnimated
                              className="mxd-testimonials-image__wrap mxd-clip-image"
                              as="div"
                              animation="clipImage"
                            >
                              <Image
                                alt="Equipe de direção criativa"
                                src="/img/avatars/800x800_ava-01.webp"
                                width={800}
                                height={800}
                              />
                            </CommonScrollAnimated>
                          </div>
                        </div>
                        <div className="col-12 col-xl-5 mxd-grid-item mxd-testimonials-sticky__column">
                          {/* testimonial card */}
                          <div className="mxd-testimonials-card fullheight">
                            <div className="mxd-testimonials-card__content">
                              <div className="mxd-testimonials-card__controls">
                                <div className="mxd-testimonials-card__quote">
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    version="1.1"
                                    viewBox="0 0 4.4 3.3"
                                  >
                                    <path d="M1.1,1.1v2.2H0V1.1h1.1ZM1.1,1.1V0h1.1v1.1h-1.1ZM3.3,1.1v2.2h-1.1V1.1h1.1ZM4.4,0v1.1h-1.1V0h1.1Z" />
                                  </svg>
                                </div>
                                <div className="mxd-testimonials-card__btngroup">
                                  <Link
                                    className="btn btn-line-icon btn-line-icon-small btn-line-default slide-right"
                                    href="/works-grid"
                                  >
                                    <TextScramble className="btn-caption mxd-scramble">
                                      Ver Projeto
                                    </TextScramble>
                                    <i>
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        version="1.1"
                                        viewBox="0 0 18 18"
                                      >
                                        <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                                      </svg>
                                    </i>
                                  </Link>
                                </div>
                              </div>
                              <p className="mxd-testimonials-card__descr">
                                A equipe dedicou tempo para mergulhar na nossa história{" "}
                                <span>
                                  e traduziu isso em uma campanha digital que dobrou nosso reconhecimento de marca.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Henrique Prado"
                                  src="/img/avatars/300x300_ava-02.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Henrique Prado
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  Fundador,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      Casa Brava
                                    </TextScramble>
                                  </Link>
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mxd-testimonials-sticky__row">
                    <div className="container-fluid p-0">
                      <div className="row g-0">
                        <div className="col-12 col-xl-3 mxd-grid-item mxd-testimonials-sticky__column margin-bottom-mobile">
                          {/* image card */}
                          <div className="mxd-testimonials-image justify-end">
                            <CommonScrollAnimated
                              className="mxd-testimonials-image__wrap mxd-clip-image"
                              as="div"
                              animation="clipImage"
                            >
                              <Image
                                alt="Produção editorial de marca"
                                src="/img/avatars/800x800_ava-02.webp"
                                width={800}
                                height={800}
                              />
                            </CommonScrollAnimated>
                          </div>
                        </div>
                        <div className="col-12 col-xl-6 mxd-grid-item mxd-testimonials-sticky__column">
                          {/* testimonial card */}
                          <div className="mxd-testimonials-card">
                            <div className="mxd-testimonials-card__controls">
                              <div className="mxd-testimonials-card__quote">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  version="1.1"
                                  viewBox="0 0 4.4 3.3"
                                >
                                  <path d="M1.1,1.1v2.2H0V1.1h1.1ZM1.1,1.1V0h1.1v1.1h-1.1ZM3.3,1.1v2.2h-1.1V1.1h1.1ZM4.4,0v1.1h-1.1V0h1.1Z" />
                                </svg>
                              </div>
                              <div className="mxd-testimonials-card__btngroup">
                                <Link
                                  className="btn btn-line-icon btn-line-icon-small btn-line-default slide-right"
                                  href="/works-grid"
                                >
                                  <TextScramble className="btn-caption mxd-scramble">
                                    Ver Projeto
                                  </TextScramble>
                                  <i>
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      version="1.1"
                                      viewBox="0 0 18 18"
                                    >
                                      <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                                    </svg>
                                  </i>
                                </Link>
                              </div>
                            </div>
                            <div className="mxd-testimonials-card__content">
                              <p className="mxd-testimonials-card__descr">
                                A Norte Criativo acertou em cheio na nossa nova linguagem visual{" "}
                                <span>
                                  e entregou uma vitrine digital moderna que elevou a percepção do nosso público.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Beatriz Nogueira"
                                  src="/img/avatars/300x300_ava-03.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Beatriz Nogueira
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  Head de Marca,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      Veloce
                                    </TextScramble>
                                  </Link>
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="col-12 col-xl-3 mxd-grid-item mxd-testimonials-sticky__column margin-bottom-mobile">
                          <div className="mxd-testimonials-image justify-start has-padding-top">
                            <CommonScrollAnimated
                              className="mxd-testimonials-image__wrap mxd-clip-image"
                              as="div"
                              animation="clipImage"
                            >
                              <Image
                                alt="Workshop de branding"
                                src="/img/avatars/800x800_ava-03.webp"
                                width={800}
                                height={800}
                              />
                            </CommonScrollAnimated>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="mxd-testimonials-sticky__row">
                    <div className="container-fluid p-0">
                      <div className="row g-0">
                        <div className="col-12 col-xl-6 mxd-grid-item mxd-testimonials-sticky__column margin-bottom-mobile has-padding-bottom">
                          {/* testimonial card */}
                          <div className="mxd-testimonials-card fullheight">
                            <div className="mxd-testimonials-card__content">
                              <div className="mxd-testimonials-card__controls">
                                <div className="mxd-testimonials-card__quote">
                                  <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    version="1.1"
                                    viewBox="0 0 4.4 3.3"
                                  >
                                    <path d="M1.1,1.1v2.2H0V1.1h1.1ZM1.1,1.1V0h1.1v1.1h-1.1ZM3.3,1.1v2.2h-1.1V1.1h1.1ZM4.4,0v1.1h-1.1V0h1.1Z" />
                                  </svg>
                                </div>
                                <div className="mxd-testimonials-card__btngroup">
                                  <Link
                                    className="btn btn-line-icon btn-line-icon-small btn-line-default slide-right"
                                    href="/works-grid"
                                  >
                                    <TextScramble className="btn-caption mxd-scramble">
                                      Ver Projeto
                                    </TextScramble>
                                    <i>
                                      <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        version="1.1"
                                        viewBox="0 0 18 18"
                                      >
                                        <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                                      </svg>
                                    </i>
                                  </Link>
                                </div>
                              </div>
                              <p className="mxd-testimonials-card__descr">
                                A atenção aos detalhes, sensibilidade estética e
                                organização nas entregas superaram nossas expectativas.{" "}
                                <span>
                                  Nossa nova campanha ganhou destaque imediato no setor.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Rafael Monteiro"
                                  src="/img/avatars/300x300_ava-04.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Rafael Monteiro
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  Sócio-Diretor,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      Atelier Paulista
                                    </TextScramble>
                                  </Link>
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="col-12 col-xl-6 mxd-grid-item mxd-testimonials-sticky__column has-padding-top">
                          {/* testimonial card */}
                          <div className="mxd-testimonials-card">
                            <div className="mxd-testimonials-card__controls">
                              <div className="mxd-testimonials-card__quote">
                                <svg
                                  xmlns="http://www.w3.org/2000/svg"
                                  version="1.1"
                                  viewBox="0 0 4.4 3.3"
                                >
                                  <path d="M1.1,1.1v2.2H0V1.1h1.1ZM1.1,1.1V0h1.1v1.1h-1.1ZM3.3,1.1v2.2h-1.1V1.1h1.1ZM4.4,0v1.1h-1.1V0h1.1Z" />
                                </svg>
                              </div>
                              <div className="mxd-testimonials-card__btngroup">
                                <Link
                                  className="btn btn-line-icon btn-line-icon-small btn-line-default slide-right"
                                  href="/works-grid"
                                >
                                  <TextScramble className="btn-caption mxd-scramble">
                                    Ver Projeto
                                  </TextScramble>
                                  <i>
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      version="1.1"
                                      viewBox="0 0 18 18"
                                    >
                                      <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                                    </svg>
                                  </i>
                                </Link>
                              </div>
                            </div>
                            <div className="mxd-testimonials-card__content">
                              <p className="mxd-testimonials-card__descr">
                                Experiência impecável do briefing ao lançamento!{" "}
                                <span>
                                  Nosso novo site finalmente reflete a personalidade da nossa marca.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Camila Teixeira"
                                  src="/img/avatars/300x300_ava-05.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Camila Teixeira
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  Diretora Criativa,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      Aura Studio
                                    </TextScramble>
                                  </Link>
                                </p>
                              </div>
                            </div>
                          </div>
                          {/* image card */}
                          <div className="mxd-testimonials-image justify-start has-padding-top">
                            <CommonScrollAnimated
                              className="mxd-testimonials-image__wrap mxd-clip-image"
                              as="div"
                              animation="clipImage"
                            >
                              <Image
                                alt="Estúdio de design e branding"
                                src="/img/avatars/800x800_ava-04.webp"
                                width={800}
                                height={800}
                              />
                            </CommonScrollAnimated>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {/* Block - Testimonials Cards End */}
            </div>
          </div>
          {/* Block - Testimonials Sticky End */}
        </div>
      </BlurSection>
    </>
  );
}
