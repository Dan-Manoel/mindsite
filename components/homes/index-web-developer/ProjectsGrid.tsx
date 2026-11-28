"use client";

import PinnedSection from "@/components/animations/PinnedSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import Link from "next/link";
import Image from "next/image";
import {
  CommonScrollAnimated,
  CommonCardBatchAnimated,
  CommonScrollAnimatedLink,
} from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";
import MxdImgAnim from "@/components/animations/MxdImgAnim";
export default function ProjectsGrid() {
  return (
    <>
      <PinnedSection
        id="works"
        blurSection
        className="mxd-section padding-top-title padding-bottom-default"
      >
        <PinnedSection.Inner>
          <div className="mxd-container grid-l-container">
            {/* Block - Section Title v04 Start */}
            <div className="mxd-block">
              <div className="mxd-section-title pre-grid">
                <div className="container-fluid p-0">
                  <div className="row g-0 d-flex flex-column-reverse flex-xl-row">
                    <div className="col-12 col-xl-3 mxd-grid-item">
                      <div className="mxd-section-title__data top-caption">
                        <div className="mxd-section-title__caption pre-controls">
                          <CommonAnimatedText
                            as="p"
                            className="t-bold t-large mxd-split-lines"
                            animation="splitLines"
                          >
                            Design inovador e
                            <span>desenvolvimento de ponta.</span>
                          </CommonAnimatedText>
                        </div>
                        <CommonScrollAnimated
                          className="mxd-section-title__controls anim-uni-in-up"
                          as="div"
                          animation="inUp"
                        >
                          <Link
                            className="btn btn-line btn-line-default"
                            href="/works-grid"
                          >
                            <TextScramble className="btn-caption mxd-scramble">
                              Todos os Projetos
                            </TextScramble>
                          </Link>
                        </CommonScrollAnimated>
                      </div>
                    </div>
                    <div className="col-12 col-xl-1 mxd-grid-item" />
                    <div className="col-12 col-xl-8 mxd-grid-item">
                      <div className="mxd-section-title__title pre-caption">
                        <CommonAnimatedText
                          as="h2"
                          className="reveal-type"
                          animation="revealType"
                        >
                          Cases em
                          <br />
                          destaque
                        </CommonAnimatedText>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Block - Section Title v04 End */}
            {/* Block - Projects Grid x3 Showcase Start */}
            <div className="mxd-block">
              <div className="mxd-projects-grid">
                <div className="container-fluid p-0">
                  <div className="row g-0 mxd-projects-grid__gallery">
                    <CommonCardBatchAnimated
                      className="col-12 col-md-6 col-xl-4 mxd-project-item animate-card-3"
                      as="div"
                      columns={3}
                    >
                      <Link
                        className="mxd-project-item__media active-cursor-permanent"
                        data-cursor-text="Ver Projeto"
                        href="/works-grid"
                      >
                        <MxdImgAnim
                          main={
                            <Image
                              alt="Prévia do projeto Plataforma SaaS B2B"
                              src="/img/works/showcase-grid-x3/pr01-01.webp"
                              width={853}
                              height={1280}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr01-05"
                              alt="Prévia do projeto Plataforma SaaS B2B"
                              src="/img/works/showcase-grid-x3/pr01-05.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr01-04"
                              alt="Prévia do projeto Plataforma SaaS B2B"
                              src="/img/works/showcase-grid-x3/pr01-04.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr01-03"
                              alt="Prévia do projeto Plataforma SaaS B2B"
                              src="/img/works/showcase-grid-x3/pr01-03.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr01-02"
                              alt="Prévia do projeto Plataforma SaaS B2B"
                              src="/img/works/showcase-grid-x3/pr01-02.webp"
                              width={853}
                              height={1280}
                            />,
                          ]}
                        />
                      </Link>
                      <div className="mxd-project-item__caption">
                        <div className="mxd-project-item__name">
                          <Link
                            className="project-name-s"
                            href="/works-grid"
                          >
                            Plataforma SaaS B2B
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Next.js
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            TypeScript
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            APIs
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            SaaS
                          </TextScramble>
                        </div>
                      </div>
                    </CommonCardBatchAnimated>
                    <CommonCardBatchAnimated
                      className="col-12 col-md-6 col-xl-4 mxd-project-item animate-card-3"
                      as="div"
                      columns={3}
                    >
                      <Link
                        className="mxd-project-item__media active-cursor-permanent"
                        data-cursor-text="Ver Projeto"
                        href="/works-grid"
                      >
                        <MxdImgAnim
                          main={
                            <Image
                              alt="Prévia do projeto Portal do Cliente e Faturamento"
                              src="/img/works/showcase-grid-x3/pr02-01.webp"
                              width={1280}
                              height={843}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr02-04"
                              alt="Prévia do projeto Portal do Cliente e Faturamento"
                              src="/img/works/showcase-grid-x3/pr02-04.webp"
                              width={1280}
                              height={843}
                            />,
                            <Image
                              key="pr02-05"
                              alt="Prévia do projeto Portal do Cliente e Faturamento"
                              src="/img/works/showcase-grid-x3/pr02-05.webp"
                              width={1280}
                              height={843}
                            />,
                            <Image
                              key="pr02-03"
                              alt="Prévia do projeto Portal do Cliente e Faturamento"
                              src="/img/works/showcase-grid-x3/pr02-03.webp"
                              width={1280}
                              height={843}
                            />,
                            <Image
                              key="pr02-02"
                              alt="Prévia do projeto Portal do Cliente e Faturamento"
                              src="/img/works/showcase-grid-x3/pr02-02.webp"
                              width={1280}
                              height={843}
                            />,
                          ]}
                        />
                      </Link>
                      <div className="mxd-project-item__caption">
                        <div className="mxd-project-item__name">
                          <Link
                            className="project-name-s"
                            href="/works-grid"
                          >
                            Portal do Cliente &amp; Faturamento
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Full Stack
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Webhooks
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            PostgreSQL
                          </TextScramble>
                        </div>
                      </div>
                    </CommonCardBatchAnimated>
                    <CommonCardBatchAnimated
                      className="col-12 col-md-6 col-xl-4 mxd-project-item animate-card-3"
                      as="div"
                      columns={3}
                    >
                      <Link
                        className="mxd-project-item__media active-cursor-permanent"
                        data-cursor-text="Ver Projeto"
                        href="/works-grid"
                      >
                        <MxdImgAnim
                          main={
                            <Image
                              alt="Prévia do projeto E-commerce Headless"
                              src="/img/works/showcase-grid-x3/pr03-01.webp"
                              width={1280}
                              height={1280}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr03-06"
                              alt="Prévia do projeto E-commerce Headless"
                              src="/img/works/showcase-grid-x3/pr03-06.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr03-02"
                              alt="Prévia do projeto E-commerce Headless"
                              src="/img/works/showcase-grid-x3/pr03-02.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr03-05"
                              alt="Prévia do projeto E-commerce Headless"
                              src="/img/works/showcase-grid-x3/pr03-05.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr03-04"
                              alt="Prévia do projeto E-commerce Headless"
                              src="/img/works/showcase-grid-x3/pr03-04.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr03-03"
                              alt="Prévia do projeto E-commerce Headless"
                              src="/img/works/showcase-grid-x3/pr03-03.webp"
                              width={1280}
                              height={1280}
                            />,
                          ]}
                        />
                      </Link>
                      <div className="mxd-project-item__caption">
                        <div className="mxd-project-item__name">
                          <Link
                            className="project-name-s"
                            href="/works-grid"
                          >
                            Arquitetura de E-commerce Headless
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Next.js
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Performance
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Checkout
                          </TextScramble>
                        </div>
                      </div>
                    </CommonCardBatchAnimated>
                    <CommonCardBatchAnimated
                      className="col-12 col-md-6 col-xl-4 mxd-project-item animate-card-3"
                      as="div"
                      columns={3}
                    >
                      <Link
                        className="mxd-project-item__media active-cursor-permanent"
                        data-cursor-text="Ver Projeto"
                        href="/works-grid"
                      >
                        <MxdImgAnim
                          main={
                            <Image
                              alt="Prévia do projeto Dashboard Analítico"
                              src="/img/works/showcase-grid-x3/pr04-01.webp"
                              width={1280}
                              height={853}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr04-02"
                              alt="Prévia do projeto Dashboard Analítico"
                              src="/img/works/showcase-grid-x3/pr04-02.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-03"
                              alt="Prévia do projeto Dashboard Analítico"
                              src="/img/works/showcase-grid-x3/pr04-03.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-04"
                              alt="Prévia do projeto Dashboard Analítico"
                              src="/img/works/showcase-grid-x3/pr04-04.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-05"
                              alt="Prévia do projeto Dashboard Analítico"
                              src="/img/works/showcase-grid-x3/pr04-05.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-06"
                              alt="Prévia do projeto Dashboard Analítico"
                              src="/img/works/showcase-grid-x3/pr04-06.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-07"
                              alt="Prévia do projeto Dashboard Analítico"
                              src="/img/works/showcase-grid-x3/pr04-07.webp"
                              width={1280}
                              height={853}
                            />,
                          ]}
                        />
                      </Link>
                      <div className="mxd-project-item__caption">
                        <div className="mxd-project-item__name">
                          <Link
                            className="project-name-s"
                            href="/works-grid"
                          >
                            Dashboard Analítico em Tempo Real
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            React
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Dados
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            UI/UX
                          </TextScramble>
                        </div>
                      </div>
                    </CommonCardBatchAnimated>
                    <CommonCardBatchAnimated
                      className="col-12 col-md-6 col-xl-4 mxd-project-item animate-card-3"
                      as="div"
                      columns={3}
                    >
                      <Link
                        className="mxd-project-item__media active-cursor-permanent"
                        data-cursor-text="Ver Projeto"
                        href="/works-grid"
                      >
                        <MxdImgAnim
                          main={
                            <Image
                              alt="Prévia do projeto Sistema de Gestão"
                              src="/img/works/showcase-grid-x3/pr05-01.webp"
                              width={853}
                              height={1280}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr05-04"
                              alt="Prévia do projeto Sistema de Gestão"
                              src="/img/works/showcase-grid-x3/pr05-04.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr05-05"
                              alt="Prévia do projeto Sistema de Gestão"
                              src="/img/works/showcase-grid-x3/pr05-05.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr05-06"
                              alt="Prévia do projeto Sistema de Gestão"
                              src="/img/works/showcase-grid-x3/pr05-06.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr05-03"
                              alt="Prévia do projeto Sistema de Gestão"
                              src="/img/works/showcase-grid-x3/pr05-03.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr05-02"
                              alt="Prévia do projeto Sistema de Gestão"
                              src="/img/works/showcase-grid-x3/pr05-02.webp"
                              width={853}
                              height={1280}
                            />,
                          ]}
                        />
                      </Link>
                      <div className="mxd-project-item__caption">
                        <div className="mxd-project-item__name">
                          <Link
                            className="project-name-s"
                            href="/works-grid"
                          >
                            Sistema de Gestão de Operações
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Node.js
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Automação
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Web App
                          </TextScramble>
                        </div>
                      </div>
                    </CommonCardBatchAnimated>
                    <CommonCardBatchAnimated
                      className="col-12 col-md-6 col-xl-4 mxd-project-item animate-card-3"
                      as="div"
                      columns={3}
                    >
                      <Link
                        className="mxd-project-item__media active-cursor-permanent"
                        data-cursor-text="Ver Projeto"
                        href="/works-grid"
                      >
                        <MxdImgAnim
                          main={
                            <Image
                              alt="Prévia do projeto Hub Corporativo"
                              src="/img/works/showcase-grid-x3/pr06-01.webp"
                              width={1280}
                              height={1280}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr06-07"
                              alt="Prévia do projeto Hub Corporativo"
                              src="/img/works/showcase-grid-x3/pr06-07.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-06"
                              alt="Prévia do projeto Hub Corporativo"
                              src="/img/works/showcase-grid-x3/pr06-06.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-05"
                              alt="Prévia do projeto Hub Corporativo"
                              src="/img/works/showcase-grid-x3/pr06-05.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-04"
                              alt="Prévia do projeto Hub Corporativo"
                              src="/img/works/showcase-grid-x3/pr06-04.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-03"
                              alt="Prévia do projeto Hub Corporativo"
                              src="/img/works/showcase-grid-x3/pr06-03.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-02"
                              alt="Prévia do projeto Hub Corporativo"
                              src="/img/works/showcase-grid-x3/pr06-02.webp"
                              width={1280}
                              height={1280}
                            />,
                          ]}
                        />
                      </Link>
                      <div className="mxd-project-item__caption">
                        <div className="mxd-project-item__name">
                          <Link
                            className="project-name-s"
                            href="/works-grid"
                          >
                            Hub Corporativo &amp; CMS Editorial
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            SEO Técnico
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            TypeScript
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Website
                          </TextScramble>
                        </div>
                      </div>
                    </CommonCardBatchAnimated>
                  </div>
                  <div className="row g-0">
                    {/* all projects link */}
                    <div className="mxd-object-link">
                      <div className="container-fluid p-0">
                        <div className="row g-0 mxd-object-link__wrap">
                          <div className="col-12 col-md-6 col-xl-4 mxd-object-link__item justify-start">
                            <CommonScrollAnimated
                              className="mxd-object-link__object mxd-slide-object"
                              as="div"
                              animation="slideObject"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                version="1.1"
                                viewBox="0 0 259 260"
                              >
                                <path d="M143.9,0v28.8h-28.8V0h28.8ZM143.9,28.8v28.8h28.8v-28.8h-28.8ZM172.7,57.6v28.8h28.8v-28.8h-28.8ZM230.2,115.2v-28.8h-28.8v28.8H0v28.8h201.4v28.8h28.8v-28.8h28.8v-28.8h-28.8ZM172.7,201.6h28.8v-28.8h-28.8v28.8ZM143.9,230.4h28.8v-28.8h-28.8v28.8ZM114.3,260h28.8v-28.8h-28.8v28.8Z" />
                              </svg>
                            </CommonScrollAnimated>
                          </div>
                          <div className="col-12 col-md-6 col-xl-4 mxd-object-link__item justify-end">
                            <div className="mxd-object-link__content">
                              <CommonScrollAnimated
                                className="mxd-object-link__btnholder anim-uni-in-up"
                                as="div"
                                animation="inUp"
                              >
                                <Link
                                  className="btn btn-line btn-line-default"
                                  href="/works-grid"
                                >
                                  <TextScramble className="btn-caption mxd-scramble">
                                    Todos os Projetos
                                  </TextScramble>
                                </Link>
                              </CommonScrollAnimated>
                              <CommonScrollAnimatedLink
                                className="mxd-object-link__media active-cursor-permanent anim-uni-in-up"
                                data-cursor-text="Todos os Projetos"
                                href="/works-grid"
                                animation="inUp"
                              >
                                <MxdImgAnim
                                  main={
                                    <Image
                                      className="centered-y"
                                      alt="Prévia do portfólio"
                                      src="/img/works/800x450_all03.webp"
                                      width={800}
                                      height={450}
                                    />
                                  }
                                  absolutes={[
                                    <Image
                                      key="all02"
                                      className="centered-y"
                                      alt="Prévia do portfólio"
                                      src="/img/works/800x450_all02.webp"
                                      width={800}
                                      height={450}
                                    />,
                                    <Image
                                      key="all01"
                                      className="centered-y"
                                      alt="Prévia do portfólio"
                                      src="/img/works/800x450_all01.webp"
                                      width={800}
                                      height={450}
                                    />,
                                    <Image
                                      key="all04"
                                      className="centered-y"
                                      alt="Prévia do portfólio"
                                      src="/img/works/800x450_all04.webp"
                                      width={800}
                                      height={450}
                                    />,
                                    <Image
                                      key="all05"
                                      className="centered-y"
                                      alt="Prévia do portfólio"
                                      src="/img/works/800x450_all05.webp"
                                      width={800}
                                      height={450}
                                    />,
                                    <Image
                                      key="all06"
                                      className="centered-y"
                                      alt="Prévia do portfólio"
                                      src="/img/works/800x450_all06.webp"
                                      width={800}
                                      height={450}
                                    />,
                                  ]}
                                />
                              </CommonScrollAnimatedLink>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Block - Projects Grid x3 Showcase End */}
          </div>
          <PinnedSection.Trigger />
        </PinnedSection.Inner>
      </PinnedSection>
    </>
  );
}
