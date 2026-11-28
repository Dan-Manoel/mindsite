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
        blurSection
        className="mxd-section padding-top-number padding-bottom-default"
      >
        <PinnedSection.Inner>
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
                            W/03
                          </TextScramble>
                        </CommonScrollAnimated>
                      </div>
                    </div>
                    <div className="col-12 col-xl-8 mxd-grid-item">
                      <div className="mxd-section-title__title">
                        <Link
                          className="active-cursor-accent"
                          data-cursor-text="Mais Projetos"
                          href="/works-grid"
                        >
                          <CommonAnimatedText
                            as="h2"
                            className="mxd-split-lines"
                            animation="splitLines"
                          >
                            Cases em
                            <br />
                            destaque
                          </CommonAnimatedText>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Block - Section Title v05 End */}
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
                              alt="Nexus Engenharia — Core Bancário e Gateway Pix"
                              src="/img/works/showcase-grid-x3/pr01-01.webp"
                              width={853}
                              height={1280}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr01-05"
                              alt="Nexus Engenharia — Core Bancário e Gateway Pix"
                              src="/img/works/showcase-grid-x3/pr01-05.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr01-04"
                              alt="Nexus Engenharia — Core Bancário e Gateway Pix"
                              src="/img/works/showcase-grid-x3/pr01-04.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr01-03"
                              alt="Nexus Engenharia — Core Bancário e Gateway Pix"
                              src="/img/works/showcase-grid-x3/pr01-03.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr01-02"
                              alt="Nexus Engenharia — Core Bancário e Gateway Pix"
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
                            Core Bancário &amp; Gateway Pix
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Fintech
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            APIs
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Cloud
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Segurança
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
                              alt="Nexus Engenharia — Plataforma SaaS Multi-tenant B2B"
                              src="/img/works/showcase-grid-x3/pr02-01.webp"
                              width={1280}
                              height={843}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr02-04"
                              alt="Nexus Engenharia — Plataforma SaaS Multi-tenant B2B"
                              src="/img/works/showcase-grid-x3/pr02-04.webp"
                              width={1280}
                              height={843}
                            />,
                            <Image
                              key="pr02-05"
                              alt="Nexus Engenharia — Plataforma SaaS Multi-tenant B2B"
                              src="/img/works/showcase-grid-x3/pr02-05.webp"
                              width={1280}
                              height={843}
                            />,
                            <Image
                              key="pr02-03"
                              alt="Nexus Engenharia — Plataforma SaaS Multi-tenant B2B"
                              src="/img/works/showcase-grid-x3/pr02-03.webp"
                              width={1280}
                              height={843}
                            />,
                            <Image
                              key="pr02-02"
                              alt="Nexus Engenharia — Plataforma SaaS Multi-tenant B2B"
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
                            Plataforma SaaS Multi-tenant B2B
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            SaaS
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Next.js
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
                              alt="Nexus Engenharia — Motor de Dados e Analytics"
                              src="/img/works/showcase-grid-x3/pr03-01.webp"
                              width={1280}
                              height={1280}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr03-06"
                              alt="Nexus Engenharia — Motor de Dados e Analytics"
                              src="/img/works/showcase-grid-x3/pr03-06.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr03-02"
                              alt="Nexus Engenharia — Motor de Dados e Analytics"
                              src="/img/works/showcase-grid-x3/pr03-02.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr03-05"
                              alt="Nexus Engenharia — Motor de Dados e Analytics"
                              src="/img/works/showcase-grid-x3/pr03-05.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr03-04"
                              alt="Nexus Engenharia — Motor de Dados e Analytics"
                              src="/img/works/showcase-grid-x3/pr03-04.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr03-03"
                              alt="Nexus Engenharia — Motor de Dados e Analytics"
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
                            Motor de Dados &amp; Analytics em Nuvem
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Cloud
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Pipelines
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            BI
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
                              alt="Nexus Engenharia — Portal Corporativo de Operações"
                              src="/img/works/showcase-grid-x3/pr04-01.webp"
                              width={1280}
                              height={853}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr04-02"
                              alt="Nexus Engenharia — Portal Corporativo de Operações"
                              src="/img/works/showcase-grid-x3/pr04-02.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-03"
                              alt="Nexus Engenharia — Portal Corporativo de Operações"
                              src="/img/works/showcase-grid-x3/pr04-03.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-04"
                              alt="Nexus Engenharia — Portal Corporativo de Operações"
                              src="/img/works/showcase-grid-x3/pr04-04.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-05"
                              alt="Nexus Engenharia — Portal Corporativo de Operações"
                              src="/img/works/showcase-grid-x3/pr04-05.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-06"
                              alt="Nexus Engenharia — Portal Corporativo de Operações"
                              src="/img/works/showcase-grid-x3/pr04-06.webp"
                              width={1280}
                              height={853}
                            />,
                            <Image
                              key="pr04-07"
                              alt="Nexus Engenharia — Portal Corporativo de Operações"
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
                            Portal Corporativo de Operações
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            ERP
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
                              alt="Nexus Engenharia — Suite de Cibersegurança e Auditoria"
                              src="/img/works/showcase-grid-x3/pr05-01.webp"
                              width={853}
                              height={1280}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr05-04"
                              alt="Nexus Engenharia — Suite de Cibersegurança e Auditoria"
                              src="/img/works/showcase-grid-x3/pr05-04.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr05-05"
                              alt="Nexus Engenharia — Suite de Cibersegurança e Auditoria"
                              src="/img/works/showcase-grid-x3/pr05-05.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr05-06"
                              alt="Nexus Engenharia — Suite de Cibersegurança e Auditoria"
                              src="/img/works/showcase-grid-x3/pr05-06.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr05-03"
                              alt="Nexus Engenharia — Suite de Cibersegurança e Auditoria"
                              src="/img/works/showcase-grid-x3/pr05-03.webp"
                              width={853}
                              height={1280}
                            />,
                            <Image
                              key="pr05-02"
                              alt="Nexus Engenharia — Suite de Cibersegurança e Auditoria"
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
                            Suite de Cibersegurança &amp; Auditoria
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Zero Trust
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Compliance
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Logs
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
                              alt="Nexus Engenharia — Ecossistema de Integrações e Webhooks"
                              src="/img/works/showcase-grid-x3/pr06-01.webp"
                              width={1280}
                              height={1280}
                            />
                          }
                          absolutes={[
                            <Image
                              key="pr06-07"
                              alt="Nexus Engenharia — Ecossistema de Integrações e Webhooks"
                              src="/img/works/showcase-grid-x3/pr06-07.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-06"
                              alt="Nexus Engenharia — Ecossistema de Integrações e Webhooks"
                              src="/img/works/showcase-grid-x3/pr06-06.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-05"
                              alt="Nexus Engenharia — Ecossistema de Integrações e Webhooks"
                              src="/img/works/showcase-grid-x3/pr06-05.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-04"
                              alt="Nexus Engenharia — Ecossistema de Integrações e Webhooks"
                              src="/img/works/showcase-grid-x3/pr06-04.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-03"
                              alt="Nexus Engenharia — Ecossistema de Integrações e Webhooks"
                              src="/img/works/showcase-grid-x3/pr06-03.webp"
                              width={1280}
                              height={1280}
                            />,
                            <Image
                              key="pr06-02"
                              alt="Nexus Engenharia — Ecossistema de Integrações e Webhooks"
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
                            Ecossistema de Integrações &amp; Webhooks
                          </Link>
                        </div>
                        <div className="mxd-project-item__tags">
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            Microsserviços
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            APIs
                          </TextScramble>
                          <TextScramble className="tag tag-s tag-medium mxd-scramble">
                            DevOps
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
                                      alt="Nexus Engenharia — Prévia do portfólio"
                                      src="/img/works/800x450_all03.webp"
                                      width={800}
                                      height={450}
                                    />
                                  }
                                  absolutes={[
                                    <Image
                                      key="all02"
                                      className="centered-y"
                                      alt="Nexus Engenharia — Prévia do portfólio"
                                      src="/img/works/800x450_all02.webp"
                                      width={800}
                                      height={450}
                                    />,
                                    <Image
                                      key="all01"
                                      className="centered-y"
                                      alt="Nexus Engenharia — Prévia do portfólio"
                                      src="/img/works/800x450_all01.webp"
                                      width={800}
                                      height={450}
                                    />,
                                    <Image
                                      key="all04"
                                      className="centered-y"
                                      alt="Nexus Engenharia — Prévia do portfólio"
                                      src="/img/works/800x450_all04.webp"
                                      width={800}
                                      height={450}
                                    />,
                                    <Image
                                      key="all05"
                                      className="centered-y"
                                      alt="Nexus Engenharia — Prévia do portfólio"
                                      src="/img/works/800x450_all05.webp"
                                      width={800}
                                      height={450}
                                    />,
                                    <Image
                                      key="all06"
                                      className="centered-y"
                                      alt="Nexus Engenharia — Prévia do portfólio"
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
