"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import CommonLoadAnimation, { CommonLoadFade } from "@/components/animations/CommonLoadAnimation";
import TextScramble from "@/components/animations/TextScramble";
import BlurSection from "@/components/animations/BlurSection";
import { trackTemplateView } from "@/lib/analytics";

export interface TemplateItem {
  name: string;
  image: string;
  href: string;
  videoWebm?: string;
  videoMp4?: string;
  tags: string[];
}

export interface PortfolioCategory {
  name: string;
  templates: TemplateItem[];
}

const PORTFOLIO_CATEGORIES: PortfolioCategory[] = [
  {
    name: "Corporate & Hubs",
    templates: [
      {
        name: "Agência Digital",
        image: "/img/demo/screens/08.webp",
        videoWebm: "/img/demo/screens/capa_8.webm",
        videoMp4: "/img/demo/screens/capa_8.mp4",
        href: "/preview/digital-agency",
        tags: ["Imagens 3D", "Carrossel Tela Cheia", "Rastro de Cursor"],
      },
      {
        name: "Portfólio Freelancer",
        image: "/img/demo/screens/04.webp",
        videoWebm: "/img/demo/screens/capa_4.webm",
        videoMp4: "/img/demo/screens/capa_4.mp4",
        href: "/preview/freelancer-portfolio",
        tags: ["Cursor de Imagem", "Slides com Zoom", "Física"],
      },
      {
        name: "Agência Criativa",
        image: "/img/demo/screens/01.webp",
        href: "/preview/branding-studio",
        tags: ["Pilha de Cartões", "Slideshow", "Texto Dividido"],
      },
      {
        name: "Empresa Inovadora",
        image: "/img/demo/screens/02.webp",
        href: "/preview/software-company",
        tags: ["Vídeo com Zoom", "Bento", "Perspectiva"],
      },
      {
        name: "Portfólio de Impacto",
        image: "/img/demo/screens/03.webp",
        href: "/preview/creative-agency",
        tags: ["Rastro de Cursor", "Prévia de Vídeo", "Pilha de Serviços"],
      },
      {
        name: "Estúdio de Design",
        image: "/img/demo/screens/05.webp",
        href: "/preview/design-studio",
        tags: ["Slideshow com Hover", "Marquee", "Física"],
      },
      {
        name: "Portfólio Completo",
        image: "/img/demo/screens/06.webp",
        href: "/preview/web-developer",
        tags: ["Bloco Fixo", "Slideshow", "Cursor de Imagem"],
      },
      {
        name: "Portfólio Pessoal",
        image: "/img/demo/screens/07.webp",
        href: "/preview/personal-portfolio",
        tags: ["Perspectiva", "Currículo", "Física"],
      },
      {
        name: "Estúdio Web",
        image: "/img/demo/screens/09.webp",
        href: "/preview/web-studio",
        tags: ["Vitrine Horizontal", "Pilha de Cartões", "Imagens no Cursor"],
      },
      {
        name: "Designer Digital",
        image: "/img/demo/screens/10.webp",
        href: "/preview/digital-designer",
        tags: ["Imagens com Inércia", "Vitrine em Tela Cheia", "Revelação de Imagens"],
      },
    ],
  },
  {
    name: "Essencial",
    templates: [
      {
        name: "Dottoressa",
        image: "/img/demo/screens/dottoressa.webp",
        href: "/preview/dottoressa",
        tags: ["Clínica & Saúde", "Agendamento", "Design Editorial", "Clean UI"],
      },
      {
        name: "Web Clinic",
        image: "/img/demo/screens/web-clinic.webp",
        href: "/preview/web-clinic",
        tags: [
          "Clínicas & Saúde",
          "Tailwind CSS v4",
          "High-Conversion"
        ],
      },
    ],
  },
  {
    name: "Biotech & Organic",
    templates: [
      {
        name: "Cosmic",
        image: "/img/demo/screens/cosmic1.webp",
        href: "/preview/cosmic",
        tags: ["Holístico", "Área de Membros", "Comunidade", "Next.js 16", "Design Arquetípico"],
      },
      {
        name: "AuraVita",
        image: "/img/demo/screens/auravita.webp",
        videoWebm: "/img/demo/screens/auravita.webm",
        videoMp4: "/img/demo/screens/auravita.mp4",
        href: "/preview/auravita",
        tags: ["Saúde Integrativa", "Cursos & Retiros", "Design Orgânico", "Clean UI"],
      },
    ],
  },
  {
    name: "Deep-Tech",
    templates: [],
  },
  {
    name: "E-commerce",
    templates: [],
  },
  {
    name: "Criadores & Portfólio",
    templates: [
      {
        name: "Nightfolio",
        image: "/img/demo/screens/nightfolio.webp",
        href: "/preview/nightfolio",
        tags: ["GSAP Scroll", "Lenis Smooth", "Next.js 16", "Dark Cinematic"],
      },
    ],
  },
];

function TemplateCard({
  template,
  categoryName,
  isDragging = false,
}: {
  template: TemplateItem;
  categoryName: string;
  isDragging?: boolean;
}) {
  const hasVideo = Boolean(template.videoWebm || template.videoMp4);
  const slug = template.href.replace(/^\/preview\//, "");
  const handleTrackView = () => {
    trackTemplateView(slug, template.name, categoryName);
  };

  return (
    <div className="demo-carousel-card" style={{ pointerEvents: isDragging ? 'none' : 'auto' }}>
      <Link
        href={template.href}
        target="_blank"
        onClick={handleTrackView}
        className="active-cursor-permanent"
        data-cursor-text="Testar ao Vivo ↗"
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16/10',
          overflow: 'hidden',
          display: 'block',
          backgroundColor: 'rgba(0,0,0,0.05)',
          borderRadius: '4px',
          border: '2px solid rgba(128, 128, 128, 0.3)'
        }}
        draggable={false}
      >
        {hasVideo ? (
          <video
            autoPlay
            loop
            muted
            playsInline
            preload="metadata"
            poster={template.image}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              pointerEvents: 'none',
              display: 'block'
            }}
          >
            {template.videoWebm && <source src={template.videoWebm} type="video/webm" />}
            {template.videoMp4 && <source src={template.videoMp4} type="video/mp4" />}
          </video>
        ) : (
          <Image
            alt={template.name}
            src={template.image}
            fill
            sizes="(max-width: 768px) 85vw, (max-width: 1024px) 50vw, 650px"
            style={{ objectFit: 'cover', pointerEvents: 'none' }}
            draggable={false}
            priority={template.name === "Nightfolio"}
          />
        )}
      </Link>

      <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
        <div style={{ flex: 1, paddingRight: '1rem', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '0.8rem' }}>
          <Link
            href={template.href}
            target="_blank"
            onClick={handleTrackView}
            style={{ fontSize: '1.8rem', fontWeight: 'bold', textDecoration: 'none', color: 'inherit', lineHeight: 1.2 }}
            draggable={false}
          >
            {template.name}
          </Link>
          <Link
            href={template.href}
            target="_blank"
            onClick={handleTrackView}
            draggable={false}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.6rem',
              padding: '0.5rem 1.2rem',
              fontFamily: 'var(--_font-accent)',
              fontSize: '1.15rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#ffffff',
              backgroundColor: 'var(--accent)',
              border: '1px solid var(--accent)',
              borderRadius: '0.2rem',
              textDecoration: 'none',
            }}
          >
            <span>Testar ao vivo ↗</span>
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '2px', textAlign: 'right', marginTop: '4px' }}>
          {template.tags.map((tag: string) => (
            <span
              key={tag}
              style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.6, fontWeight: 'bold' }}
            >
              <TextScramble className="mxd-scramble">
                {tag}
              </TextScramble>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

const DesktopSeparator = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, opacity: 0.3, padding: '0 1rem' }}>
    <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4" fill="currentColor" />
    </svg>
  </div>
);

function DesktopCategoryCarousel({ category }: { category: PortfolioCategory }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(true);
  const templates = category.templates;
  const [fadeKey, setFadeKey] = useState(0);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const step = isMobile ? 1 : 2;

  const handlePrev = () => {
    setCurrentIndex((prev) => {
      let nextIdx = prev - step;
      if (nextIdx < 0) {
        nextIdx = Math.max(0, templates.length - (templates.length % step === 0 ? step : 1));
      }
      return nextIdx;
    });
    setFadeKey(k => k + 1);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => {
      let nextIdx = prev + step;
      if (nextIdx >= templates.length) {
        nextIdx = 0;
      }
      return nextIdx;
    });
    setFadeKey(k => k + 1);
  };

  if (templates.length === 0) return null;

  // Renderização centralizada limpa quando a categoria possui apenas 1 item cadastrado
  if (templates.length === 1) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', width: '100%', paddingBottom: '2rem' }}>
        <TemplateCard template={templates[0]} categoryName={category.name} />
      </div>
    );
  }

  const card1 = templates[currentIndex];
  const nextIdx = (currentIndex + 1) % templates.length;
  const card2 = templates[nextIdx];

  return (
    <div className={`demo-carousel-wrapper ${templates.length <= 2 ? 'hide-desktop-controls' : ''}`}>
      <div
        onClick={handlePrev}
        className="carousel-control prev opacity-50 hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
        aria-label="Item anterior"
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M19 12H5M5 12L12 19M5 12L12 5" />
        </svg>
      </div>

      <div key={fadeKey} className="desktop-carousel-fade carousel-cards-container">
        <TemplateCard template={card1} categoryName={category.name} />
        {!isMobile && (
          <>
            <DesktopSeparator />
            {card2 && <TemplateCard template={card2} categoryName={category.name} />}
          </>
        )}
      </div>

      <div
        onClick={handleNext}
        className="carousel-control next opacity-50 hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
        aria-label="Próximo item"
      >
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12H19M19 12L12 5M19 12L12 19" />
        </svg>
      </div>
    </div>
  );
}

export default function DemoGrid() {
  return (
    <CommonLoadAnimation>
      <style dangerouslySetInnerHTML={{
        __html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .demo-carousel-container { display: flex; overflow-x: auto; scroll-behavior: smooth; gap: 2rem; padding-bottom: 2rem; user-select: none; }
        .demo-carousel-card { scroll-snap-align: start; flex-shrink: 0; display: flex; flex-direction: column; width: 85vw; max-width: 650px; }
        .demo-carousel-container.dragging { scroll-snap-type: none; scroll-behavior: auto; cursor: grabbing; }
        .demo-carousel-container:not(.dragging) { scroll-snap-type: x mandatory; cursor: grab; }
        @media (min-width: 768px) { .demo-carousel-card { width: 50vw; } }
        @media (min-width: 1024px) { .demo-carousel-card { width: 650px; } }
        
        .desktop-carousel-fade {
          animation: desktopFadeIn 0.3s ease-out forwards;
        }
        @keyframes desktopFadeIn {
          0% { opacity: 0; transform: scale(0.98); }
          100% { opacity: 1; transform: scale(1); }
        }
        
        .demo-carousel-wrapper {
          display: flex;
          flex-direction: row;
          flex-wrap: wrap;
          justify-content: center;
          align-items: center;
          width: 100%;
          padding-bottom: 2rem;
          gap: 1.5rem;
        }
        .carousel-cards-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1rem;
          width: 100%;
          order: 1;
        }
        .carousel-control { padding: 1rem; }
        .carousel-control.prev { order: 2; }
        .carousel-control.next { order: 3; }

        @media (min-width: 768px) {
          .demo-carousel-wrapper { flex-wrap: nowrap; }
          .carousel-cards-container { flex-direction: row; width: auto; order: unset; }
          .carousel-control.prev { order: unset; }
          .carousel-control.next { order: unset; }
          .hide-desktop-controls .carousel-control { display: none !important; }
        }
      `}} />
      <BlurSection id="demo" className="mxd-section" style={{ width: '100%' }}>
        {/* Introdução Comercial da Vitrine */}
        <div className="mxd-container grid-l-container" style={{ paddingTop: '2.6rem', paddingBottom: '1rem' }}>
          <div className="mxd-block">
            <div style={{ maxWidth: '880px' }}>
              <span
                style={{
                  display: 'inline-block',
                  fontFamily: 'var(--_font-accent)',
                  fontSize: '1.2rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.12rem',
                  color: 'var(--accent)',
                  marginBottom: '1.2rem',
                }}
              >
                [ VITRINE INTERATIVA DE MODELOS ]
              </span>
              <h2
                style={{
                  fontFamily: 'var(--_font-default)',
                  fontSize: 'clamp(2.8rem, 4vw, 4.6rem)',
                  fontWeight: 700,
                  color: 'var(--t-bright)',
                  letterSpacing: '-0.03em',
                  lineHeight: 1.15,
                  margin: '0 0 1.6rem 0',
                }}
              >
                Teste nossos modelos funcionando ao vivo.
              </h2>
              <p
                style={{
                  fontFamily: 'var(--_font-default)',
                  fontSize: '1.6rem',
                  color: 'var(--t-medium)',
                  lineHeight: 1.6,
                  margin: 0,
                }}
              >
                Clique em qualquer projeto abaixo para navegar no site real. Você
                pode usar uma dessas bases para acelerar sua entrega com menor
                custo, ou usá-las como referência para um projeto exclusivo.
              </p>
            </div>
          </div>
        </div>

        {PORTFOLIO_CATEGORIES.map((category, index) => {
          if (category.templates.length === 0) return null;

          return (
            <CommonLoadFade key={category.name} index={index}>
              <section style={{ width: '100%', padding: '4rem 0' }}>
                <div style={{ padding: '0 2rem', maxWidth: '1600px', margin: '0 auto', width: '100%' }}>
                  <h2
                    className="font-heading font-bold"
                    style={{ marginBottom: '2.5rem', fontSize: '3rem', letterSpacing: '-0.02em', color: 'var(--text-color, inherit)' }}
                  >
                    {category.name}
                  </h2>

                  <DesktopCategoryCarousel category={category} />

                </div>
              </section>
            </CommonLoadFade>
          );
        })}
      </BlurSection>
    </CommonLoadAnimation>
  );
}