"use client";

import Image from "next/image";
import BlurSection from "@/components/animations/BlurSection";
import CommonLoadAnimation, {
  CommonLoadFade,
} from "@/components/animations/CommonLoadAnimation";
import { CommonCardBatchAnimated } from "@/components/animations/CommonScrollAnimated";
import { clientProjects, type ClientProject } from "@/data/clientProjects";

function ClientProjectCardContent({ project }: { project: ClientProject }) {
  const isLive = project.status === "live" && Boolean(project.liveUrl);

  return (
    <>
      <div className="mxd-client-card__media">
        <Image
          src={project.image}
          alt={`Capa do projeto ${project.name} desenvolvido pela MindSite`}
          fill
          sizes="(max-width: 767px) 100vw, (max-width: 1199px) 50vw, 33vw"
          style={{
            objectFit: "cover",
            objectPosition: "top center",
          }}
        />
      </div>

      <div className="mxd-client-card__body">
        <div className="mxd-client-card__meta-row">
          <span className="mxd-client-card__category">{project.category}</span>
          {isLive ? (
            <span className="mxd-client-card__cta">
              <span>Visitar ao vivo</span>
              <span className="mxd-client-card__cta-arrow" aria-hidden="true">
                ↗
              </span>
            </span>
          ) : (
            <span className="mxd-client-card__status">
              {project.status === "private"
                ? "Sistema Privado / SaaS"
                : "Em breve"}
            </span>
          )}
        </div>

        <h2 className="mxd-client-card__title">{project.name}</h2>

        <p className="mxd-client-card__description">{project.description}</p>

        <p className="mxd-client-card__tags-line">
          {project.tags.join(" · ")}
        </p>
      </div>
    </>
  );
}

export default function ProjectsGridX3Showcase() {
  return (
    <CommonLoadAnimation>
      <BlurSection className="mxd-section mxd-works-grid-section">
        <div className="mxd-container grid-l-container">
          {/* Bloco - Grade x3 de Projetos Reais de Clientes (sem PinnedSection conflitante) */}
          <CommonLoadFade index={0}>
            <div className="mxd-block loading-fade">
              <div className="mxd-projects-grid">
                <div className="container-fluid p-0">
                  <div className="row g-0 mxd-projects-grid__gallery">
                    {clientProjects.map((project) => {
                      const isLive =
                        project.status === "live" && Boolean(project.liveUrl);

                      return (
                        <CommonCardBatchAnimated
                          key={project.slug}
                          className="col-12 col-md-6 col-xl-4 mxd-project-item mxd-client-grid-col animate-card-3"
                          as="div"
                          columns={3}
                        >
                          {isLive && project.liveUrl ? (
                            <a
                              href={project.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mxd-client-card mxd-client-card--live active-cursor-permanent"
                              data-cursor-text="Visitar Site ↗"
                              aria-label={`Visitar o site ao vivo de ${project.name}`}
                            >
                              <ClientProjectCardContent project={project} />
                            </a>
                          ) : (
                            <div className="mxd-client-card mxd-client-card--static">
                              <ClientProjectCardContent project={project} />
                            </div>
                          )}
                        </CommonCardBatchAnimated>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </CommonLoadFade>
          {/* Bloco - Fim da Grade x3 de Projetos Reais */}
        </div>
      </BlurSection>
    </CommonLoadAnimation>
  );
}
