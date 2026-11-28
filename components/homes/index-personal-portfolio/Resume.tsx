"use client";

import Link from "next/link";
import PinnedSection from "@/components/animations/PinnedSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import Image from "next/image";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";

const EXPERIENCE_ITEMS = [
  {
    role: "Diretora de Arte & UI/UX Sênior",
    company: "Estúdio Alvorada",
    period: "2024 - atual",
    image: "/img/illustrations/resume01.webp",
  },
  {
    role: "Lead Product Designer",
    company: "Vórtice Digital",
    period: "2022 - 2024",
    image: "/img/illustrations/resume02.webp",
  },
  {
    role: "Designer de Marca Sênior",
    company: "Casa Forma Branding",
    period: "2020 - 2022",
    image: "/img/illustrations/resume03.webp",
  },
  {
    role: "UI Designer",
    company: "Núcleo Interativo",
    period: "2018 - 2020",
    image: "/img/illustrations/resume04.webp",
  },
  {
    role: "Designer Gráfico",
    company: "Atelier Tipográfico SP",
    period: "2016 - 2018",
    image: "/img/illustrations/resume05.webp",
  },
];

const EDUCATION_ITEMS = [
  {
    course: "Pós-graduação em UX & Produto",
    institution: "ESPM São Paulo",
    period: "2021 - 2022",
    image: "/img/illustrations/resume08.webp",
  },
  {
    course: "Bacharelado em Design Gráfico",
    institution: "FAU-USP",
    period: "2015 - 2019",
    image: "/img/illustrations/resume07.webp",
  },
  {
    course: "Direção de Arte Editorial",
    institution: "Panamericana Escola de Arte",
    period: "2017 - 2018",
    image: "/img/illustrations/resume06.webp",
  },
];

const TOOLBOX_LEFT = [
  { name: "Design de Interface", icon: "/img/tech/icon-figma.svg" },
  { name: "Adobe Photoshop", icon: "/img/tech/icon-photoshop.svg" },
  { name: "Adobe Illustrator", icon: "/img/tech/icon-illustrator.svg" },
  { name: "Sketch", icon: "/img/tech/icon-sketch.svg" },
];

const TOOLBOX_RIGHT = [
  { name: "Blender 3D", icon: "/img/tech/icon-blender.svg" },
  { name: "Direção Visual & IA", icon: "/img/tech/icon-midjourney.svg" },
  { name: "Prototipação Web", icon: "/img/tech/icon-unicorn.svg" },
  { name: "Notion", icon: "/img/tech/icon-notion.svg" },
];

export default function Resume() {
  return (
    <>
      <PinnedSection
        blurSection
        className="mxd-section padding-top-number padding-bottom-default"
      >
        <PinnedSection.Inner>
          <div className="mxd-container grid-l-container">
            {/* Section Title v06 Start */}
            <div className="mxd-block">
              <div className="mxd-section-title">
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
                            CV/04
                          </TextScramble>
                        </CommonScrollAnimated>
                      </div>
                    </div>
                    <div className="col-12 col-xl-8 mxd-grid-item">
                      <div className="mxd-section-title__title pre-caption-extra">
                        <Link
                          className="active-cursor-accent"
                          data-cursor-text="Fale Comigo"
                          href="/contact"
                        >
                          <CommonAnimatedText
                            as="h2"
                            className="mxd-split-lines"
                            animation="splitLines"
                          >
                            Minha jornada
                            <br />
                            criativa
                          </CommonAnimatedText>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mxd-section-info">
                <div className="container-fluid p-0">
                  <div className="row g-0 d-flex flex-column-reverse flex-xl-row">
                    <div className="col-12 col-xl-4 mxd-grid-item" />
                    <div className="col-12 col-xl-8 mxd-grid-item">
                      <div className="mxd-section-info__descr">
                        <p className="t-extra t-bold">
                          <Link data-cursor-text="Fale Comigo" href="/contact">
                            <CommonAnimatedText
                              as="span"
                              className="active-cursor-accent mxd-split-lines"
                              animation="splitLines"
                            >
                              Mais de oito anos conectando direção de arte,
                              branding e design de produto em São Paulo.{" "}
                              <span>
                                Construo sistemas visuais sólidos e interfaces
                                editoriais que elevam o valor percebido de cada
                                marca.
                              </span>
                            </CommonAnimatedText>
                          </Link>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* Section Title v06 End */}

            {/* Section Subtitle [01] Experiência */}
            <div className="mxd-block">
              <div className="mxd-section-subtitle padding-info-top">
                <div className="container-fluid p-0">
                  <div className="row g-0">
                    <div className="col-12 col-xl-4 mxd-grid-item" />
                    <div className="col-12 col-xl-8 mxd-grid-item">
                      <div className="mxd-section-subtitle__tagline">
                        <CommonScrollAnimated
                          className="anim-uni-in-up"
                          as="p"
                          animation="inUp"
                        >
                          <span className="tag tag-m meta-tag">
                            [01] Experiência
                          </span>
                        </CommonScrollAnimated>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mxd-block">
              <div className="mxd-resume">
                {EXPERIENCE_ITEMS.map((item) => (
                  <div key={`${item.role}-${item.company}`} className="mxd-resume__item">
                    <div className="container-fluid px-0 mxd-resume__inner">
                      <div className="row g-0">
                        <div className="col-12 col-xl-4 mxd-grid-item">
                          <div className="mxd-resume__title">
                            <p>{item.role}</p>
                          </div>
                        </div>
                        <div className="col-12 col-xl-3 mxd-grid-item">
                          <div className="mxd-resume__image">
                            <Image
                              alt={`${item.role} — ${item.company}`}
                              src={item.image}
                              width={1000}
                              height={455}
                            />
                          </div>
                        </div>
                        <div className="col-12 col-xl-3 mxd-grid-item">
                          <div className="mxd-resume__link">
                            <p>
                              <Link href="/works-grid">{item.company}</Link>
                            </p>
                          </div>
                        </div>
                        <div className="col-12 col-xl-2 mxd-grid-item">
                          <div className="mxd-resume__date">
                            <p>{item.period}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section Subtitle [02] Formação */}
            <div className="mxd-block">
              <div className="mxd-section-subtitle padding-default">
                <div className="container-fluid p-0">
                  <div className="row g-0">
                    <div className="col-12 col-xl-4 mxd-grid-item" />
                    <div className="col-12 col-xl-8 mxd-grid-item">
                      <CommonScrollAnimated
                        className="mxd-section-subtitle__tagline anim-uni-in-up"
                        as="div"
                        animation="inUp"
                      >
                        <CommonScrollAnimated
                          className="anim-uni-in-up"
                          as="p"
                          animation="inUp"
                        >
                          <span className="tag tag-m meta-tag">
                            [02] Formação
                          </span>
                        </CommonScrollAnimated>
                      </CommonScrollAnimated>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mxd-block">
              <div className="mxd-resume">
                {EDUCATION_ITEMS.map((item) => (
                  <div key={item.course} className="mxd-resume__item">
                    <div className="container-fluid px-0 mxd-resume__inner">
                      <div className="row g-0">
                        <div className="col-12 col-xl-4 mxd-grid-item">
                          <div className="mxd-resume__title">
                            <p>{item.course}</p>
                          </div>
                        </div>
                        <div className="col-12 col-xl-3 mxd-grid-item">
                          <div className="mxd-resume__image">
                            <Image
                              alt={`${item.course} — ${item.institution}`}
                              src={item.image}
                              width={1000}
                              height={455}
                            />
                          </div>
                        </div>
                        <div className="col-12 col-xl-3 mxd-grid-item">
                          <div className="mxd-resume__link">
                            <p>
                              <Link href="/about-us">{item.institution}</Link>
                            </p>
                          </div>
                        </div>
                        <div className="col-12 col-xl-2 mxd-grid-item">
                          <div className="mxd-resume__date">
                            <p>{item.period}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Section Subtitle [03] Ferramentas */}
            <div className="mxd-block">
              <div className="mxd-section-subtitle padding-default pre-grid-mobile">
                <div className="container-fluid p-0">
                  <div className="row g-0">
                    <div className="col-12 col-xl-4 mxd-grid-item" />
                    <div className="col-12 col-xl-8 mxd-grid-item">
                      <CommonScrollAnimated
                        className="mxd-section-subtitle__tagline anim-uni-in-up"
                        as="div"
                        animation="inUp"
                      >
                        <CommonScrollAnimated
                          className="anim-uni-in-up"
                          as="p"
                          animation="inUp"
                        >
                          <span className="tag tag-m meta-tag">
                            [03] Ferramentas do dia a dia
                          </span>
                        </CommonScrollAnimated>
                      </CommonScrollAnimated>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="mxd-block">
              <div className="container-fluid p-0">
                <div className="row g-0">
                  <div className="col-12 col-xl-4 mxd-grid-item" />
                  <div className="col-12 col-xl-4 mxd-grid-item">
                    <div className="mxd-toolbox">
                      {TOOLBOX_LEFT.map((tool) => (
                        <div key={tool.name} className="mxd-toolbox__item">
                          <CommonScrollAnimated
                            className="mxd-toolbox__divider divider-top anim-uni-clip-in"
                            as="div"
                            animation="clipIn"
                          />
                          <CommonScrollAnimated
                            className="mxd-toolbox__icon anim-uni-slide-down"
                            as="div"
                            animation="slideDownLine"
                          >
                            <Image
                              alt={tool.name}
                              src={tool.icon}
                              width={50}
                              height={40}
                            />
                          </CommonScrollAnimated>
                          <CommonScrollAnimated
                            className="mxd-toolbox__name anim-uni-slide-down"
                            as="div"
                            animation="slideDownLine"
                          >
                            <p>{tool.name}</p>
                          </CommonScrollAnimated>
                          <CommonScrollAnimated
                            className="mxd-toolbox__divider divider-bottom anim-uni-clip-in"
                            as="div"
                            animation="clipIn"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="col-12 col-xl-4 mxd-grid-item">
                    <div className="mxd-toolbox">
                      {TOOLBOX_RIGHT.map((tool) => (
                        <div key={tool.name} className="mxd-toolbox__item">
                          <CommonScrollAnimated
                            className="mxd-toolbox__divider divider-top anim-uni-clip-in"
                            as="div"
                            animation="clipIn"
                          />
                          <CommonScrollAnimated
                            className="mxd-toolbox__icon anim-uni-slide-down"
                            as="div"
                            animation="slideDownLine"
                          >
                            <Image
                              alt={tool.name}
                              src={tool.icon}
                              width={50}
                              height={40}
                            />
                          </CommonScrollAnimated>
                          <CommonScrollAnimated
                            className="mxd-toolbox__name anim-uni-slide-down"
                            as="div"
                            animation="slideDownLine"
                          >
                            <p>{tool.name}</p>
                          </CommonScrollAnimated>
                          <CommonScrollAnimated
                            className="mxd-toolbox__divider divider-bottom anim-uni-clip-in"
                            as="div"
                            animation="clipIn"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <PinnedSection.Trigger />
        </PinnedSection.Inner>
      </PinnedSection>
    </>
  );
}
