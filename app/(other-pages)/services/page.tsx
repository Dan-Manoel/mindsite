import { Metadata } from "next";
import InnerHeadline from "@/components/other-pages/services/InnerHeadline";
import ServicesDescriptionStack from "@/components/other-pages/services/ServicesDescriptionStack";
import ServicesCTA from "@/components/other-pages/services/ServicesCTA";
import ParallaxDividerImage from "@/components/other-pages/services/ParallaxDividerImage";
import BlogPreview from "@/components/other-pages/services/BlogPreview";
import CTAWithMarquee from "@/components/other-pages/services/CTAWithMarquee";

export const metadata: Metadata = {
  title:
    "Serviços de Criação de Sites, Lojas Virtuais e Sistemas SaaS | MindSite",
  description:
    "Desenvolvimento de sites profissionais em Next.js, lojas virtuais com checkout Pix, sistemas web SaaS sob medida e integrações com WhatsApp, ERPs e IA. Atendimento em São Paulo e todo o Brasil.",
};

const servicesJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfessionalService",
  name: "MindSite",
  url: "https://www.mindsite.com.br/services",
  areaServed: {
    "@type": "Country",
    name: "Brasil",
  },
  address: {
    "@type": "PostalAddress",
    streetAddress: "Av. Paulista, 2537 - Bela Vista",
    addressLocality: "São Paulo",
    addressRegion: "SP",
    postalCode: "01310-100",
    addressCountry: "BR",
  },
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Serviços de Engenharia Digital MindSite",
    url: "https://www.mindsite.com.br/services",
    itemListElement: [
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Sites e Landing Pages",
          url: "https://www.mindsite.com.br/services#services",
          description:
            "Sites institucionais e landing pages de alta conversão em Next.js com carregamento sub-1s, SEO técnico avançado e foco em Google Ads e WhatsApp.",
        },
      },
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Lojas Virtuais e E-commerce",
          url: "https://www.mindsite.com.br/services#services",
          description:
            "Lojas virtuais sob medida com checkout transparente via Pix e cartão, cálculo automático de frete, catálogo dinâmico e zero comissão por venda.",
        },
      },
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Sistemas Web e SaaS",
          url: "https://www.mindsite.com.br/services#services",
          description:
            "Sistemas web sob medida em TypeScript e PostgreSQL no Supabase: portais de clientes, painéis administrativos, dashboards financeiros e faturamento automatizado.",
        },
      },
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Aplicativos, Integrações e Sustentação",
          url: "https://www.mindsite.com.br/services#services",
          description:
            "Integrações com WhatsApp, CRMs, ERPs, gateways de pagamento, assinatura digital, automações com N8N e IA, além de planos de sustentação mensal.",
        },
      },
    ],
  },
};

export default function ServicesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(servicesJsonLd) }}
      />
      <InnerHeadline />
      <ServicesDescriptionStack />
      <ServicesCTA />
      <ParallaxDividerImage />
      <BlogPreview />
      <CTAWithMarquee />
    </>
  );
}
