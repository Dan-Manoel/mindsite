import Link from "next/link";
import BlurSection from "@/components/animations/BlurSection";
import Image from "next/image";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import TextScramble from "@/components/animations/TextScramble";

export default function TestimonialsSticky() {
  return (
    <>
      <BlurSection className="mxd-section padding-top-title padding-bottom-default">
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
                              Algumas palavras
                              <br />
                              dos nossos clientes
                            </CommonAnimatedText>
                          </div>
                          <CommonScrollAnimated
                            className="mxd-section-title__image centered anim-uni-in-up"
                            as="div"
                            animation="inUp"
                          >
                            <p className="t-small t-muted">
                              4.9 / 5.0 · Índice de satisfação em projetos de performance e engenharia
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
                                A Pulso Digital reduziu nosso tempo de carregamento pela metade{" "}
                                <span>
                                  e elevou em 42% a taxa de conversão das campanhas.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Eduardo Vasconcelos"
                                  src="/img/avatars/300x300_ava-01.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Eduardo Vasconcelos
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  Diretor de Produto,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      Nexa Saúde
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
                                alt="Equipe de engenharia digital"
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
                                A equipe entendeu exatamente os gargalos do nosso e-commerce{" "}
                                <span>
                                  e entregou uma jornada de compra fluida e muito mais rápida no celular.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Fernanda Alencar"
                                  src="/img/avatars/300x300_ava-02.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Fernanda Alencar
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  CMO,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      Loja Brisa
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
                                alt="Colaboração em produto digital"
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
                                Raro encontrar uma agência que domine tão bem design e código.{" "}
                                <span>
                                  Entregaram nossa nova plataforma no prazo e com estabilidade impecável.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Thiago Bastos"
                                  src="/img/avatars/300x300_ava-03.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Thiago Bastos
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  CEO,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      Vektor Logística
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
                                alt="Planejamento de performance"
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
                                Nosso custo por lead caiu logo no primeiro mês após o lançamento.{" "}
                                <span>
                                  A integração entre SEO técnico, copy e velocidade fez toda a diferença.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Larissa Duarte"
                                  src="/img/avatars/300x300_ava-04.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Larissa Duarte
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  Head de Growth,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      NuvemPay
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
                                Parceria de verdade do primeiro sprint à sustentação contínua.{" "}
                                <span>
                                  A Pulso Digital virou o braço técnico que precisávamos para escalar.
                                </span>
                              </p>
                            </div>
                            <div className="mxd-testimonials-card__author">
                              <div className="mxd-testimonials-card__photo">
                                <Image
                                  alt="Gustavo Ferraz"
                                  src="/img/avatars/300x300_ava-05.webp"
                                  width={300}
                                  height={300}
                                />
                              </div>
                              <div className="mxd-testimonials-card__data">
                                <p className="mxd-testimonials-card__name">
                                  Gustavo Ferraz
                                </p>
                                <p className="mxd-testimonials-card__position">
                                  Co-fundador,{" "}
                                  <Link href="/works-grid">
                                    <TextScramble className="mxd-scramble">
                                      Kora Tech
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
                                alt="Equipe de produto e design"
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
