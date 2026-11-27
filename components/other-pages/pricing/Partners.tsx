"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import BlurSection from "@/components/animations/BlurSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";

interface EcosystemClient {
  name: string;
  src: string;
  description: string;
  url: string;
}

const ECOSYSTEM_CLIENTS: EcosystemClient[] = [
  {
    name: "Instituto Xamã",
    src: "/img/clients/instituto-xama.webp",
    description: "Plataforma de imersões e e-commerce sob medida.",
    url: "https://institutoxama.org.br",
  },
  {
    name: "Instituto Kokopelli",
    src: "/img/clients/instituto-kokopelli.webp",
    description: "Portal institucional e captação corporativa.",
    url: "https://institutokokopelli.com.br",
  },
  {
    name: "Rei da Pimenta",
    src: "/img/clients/rei-da-pimenta.webp",
    description: "E-commerce artesanal de alta conversão.",
    url: "https://reidapimenta.com.br",
  },
  {
    name: "Cuidando com Amor",
    src: "/img/clients/cuidando-com-amor.webp",
    description: "Site institucional e estrutura de Google Ads.",
    url: "https://www.cuidandocomamorhome.com.br",
  },
  {
    name: "Dra. Francis Koller",
    src: "/img/clients/dra-frances-coller.png",
    description: "Presença digital focada em autoridade profissional.",
    url: "https://drafranciskoller.com.br",
  },
  {
    name: "Lah Essence",
    src: "/img/clients/lah-essence.webp",
    description: "Vitrine digital e loja online de marca autoral.",
    url: "https://lahessence.com.br",
  },
  {
    name: "Alfa Fit",
    src: "/img/clients/alfa-fit.webp",
    description: "Sistema web e plataforma de gestão em nuvem.",
    url: "https://alfafit.com.br",
  },
];

const VISIBLE_COUNT = 4;

function formatTwoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

export default function Partners() {
  const [startIndex, setStartIndex] = useState(0);
  const maxStartIndex = Math.max(0, ECOSYSTEM_CLIENTS.length - VISIBLE_COUNT);

  const visibleClients = ECOSYSTEM_CLIENTS.slice(
    startIndex,
    startIndex + VISIBLE_COUNT,
  );
  const rangeStart = startIndex + 1;
  const rangeEnd = startIndex + visibleClients.length;

  const handlePrev = () => {
    setStartIndex((prev) => Math.max(0, prev - 1));
  };

  const handleNext = () => {
    setStartIndex((prev) => Math.min(maxStartIndex, prev + 1));
  };

  return (
    <BlurSection className="mxd-section padding-top-title padding-bottom-t-medium">
      <div className="mxd-container grid-l-container">
        <div className="mxd-block">
          <div className="container-fluid p-0">
            <div className="row g-0">
              {/* Coluna Esquerda: Título + Link para vitrine completa */}
              <div className="col-12 col-xl-5 mxd-grid-item">
                <div className="mxd-section-title pre-grid-xl-mobile">
                  <div className="container-fluid p-0">
                    <div className="row g-0">
                      <div className="col-12">
                        <div className="mxd-section-title__title mxd-partners-title-wrap">
                          <CommonAnimatedText
                            as="h2"
                            className="mxd-split-lines mxd-partners-title"
                            animation="splitLines"
                          >
                            Ecossistemas
                            <br />
                            em Produção
                          </CommonAnimatedText>
                        </div>
                        <p className="mxd-partners-lead">
                          Projetos ativos desenvolvidos e sustentados pela
                          MindSite em operação real.
                        </p>
                        <div className="mxd-partners-all-link-wrap">
                          <Link
                            href="/works-grid"
                            className="mxd-partners-all-link"
                          >
                            <span>Ver todos os projetos ao vivo</span>
                            <span
                              className="mxd-partners-all-link__arrow"
                              aria-hidden="true"
                            >
                              ↗
                            </span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Coluna Direita: Janela de 4 Clientes + Controles ↑ / ↓ sem scroll interno */}
              <div className="col-12 col-xl-7 mxd-grid-item px-xl-4">
                <div className="mxd-partners-controls">
                  <span className="mxd-partners-counter">
                    {formatTwoDigits(rangeStart)}–{formatTwoDigits(rangeEnd)} /{" "}
                    {formatTwoDigits(ECOSYSTEM_CLIENTS.length)}
                  </span>
                  <div className="mxd-partners-nav-btns">
                    <button
                      type="button"
                      className="mxd-partners-nav-btn"
                      onClick={handlePrev}
                      disabled={startIndex === 0}
                      aria-label="Ver clientes anteriores"
                      title="Anterior"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="mxd-partners-nav-btn"
                      onClick={handleNext}
                      disabled={startIndex >= maxStartIndex}
                      aria-label="Ver próximos clientes"
                      title="Próximo"
                    >
                      ↓
                    </button>
                  </div>
                </div>

                <div className="mxd-partners-list">
                  {visibleClients.map((client) => (
                    <a
                      key={client.name}
                      href={client.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mxd-partners-row"
                      aria-label={`Visitar o projeto ${client.name}`}
                    >
                      <div className="mxd-partners-row__logo">
                        <Image
                          alt={`Logo ${client.name}`}
                          src={client.src}
                          fill
                          sizes="120px"
                          style={{
                            objectFit: "contain",
                            objectPosition: "center",
                          }}
                        />
                      </div>

                      <div className="mxd-partners-row__info">
                        <div className="mxd-partners-row__head">
                          <h3 className="mxd-partners-row__name">
                            {client.name}
                          </h3>
                          <span
                            className="mxd-partners-row__arrow"
                            aria-hidden="true"
                          >
                            ↗
                          </span>
                        </div>
                        <p className="mxd-partners-row__descr">
                          {client.description}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </BlurSection>
  );
}
