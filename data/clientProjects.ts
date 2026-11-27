export type ClientProjectStatus = "live" | "coming-soon" | "private";

export interface ClientProject {
  slug: string;
  name: string;
  category: string;
  description: string;
  image: string;
  liveUrl?: string;
  status: ClientProjectStatus;
  tags: string[];
}

export const clientProjects: ClientProject[] = [
  {
    slug: "instituto-xama",
    name: "Instituto Xamã",
    category: "Plataforma & E-commerce",
    description:
      "Ecossistema digital completo unindo páginas de imersões, área de gestão e loja virtual integrada.",
    image: "/img/clients/covers/instituto-xama.webp",
    liveUrl: "https://institutoxama.org.br",
    status: "live",
    tags: ["Next.js", "E-commerce", "Supabase"],
  },
  {
    slug: "instituto-kokopelli",
    name: "Instituto Kokopelli",
    category: "Portal Institucional",
    description:
      "Portal editorial de alta performance com captação corporativa, integração com Instagram e disparo automático de propostas.",
    image: "/img/clients/covers/instituto-kokopelli.webp",
    liveUrl: "https://institutokokopelli.com.br",
    status: "live",
    tags: ["Portal Web", "Captação B2B", "Alta Performance"],
  },
  {
    slug: "rei-da-pimenta",
    name: "Rei da Pimenta",
    category: "E-commerce Artesanal",
    description:
      "Loja virtual sob medida com catálogo interativo por intensidade, vídeos de produtos e checkout integrado.",
    image: "/img/clients/covers/rei-da-pimenta.webp",
    liveUrl: "https://reidapimenta.com.br",
    status: "live",
    tags: ["Loja Virtual", "Identidade Visual", "Checkout"],
  },
  {
    slug: "cuidando-com-amor",
    name: "Cuidando com Amor",
    category: "Site Institucional & Tráfego",
    description:
      "Site de alta conversão para home care estruturado para campanhas de Google Ads, SEO local e captação via WhatsApp.",
    image: "/img/clients/covers/cuidando-com-amor.webp",
    liveUrl: "https://www.cuidandocomamorhome.com.br",
    status: "live",
    tags: ["Landing Page", "Google Ads", "SEO Local"],
  },
  {
    slug: "dra-francis-koller",
    name: "Dra. Francis Koller",
    category: "Site Institucional",
    description:
      "Presença digital sofisticada focada em autoridade profissional, agendamento rápido e navegação mobile-first.",
    image: "/img/clients/covers/dra-francis-koller.webp",
    liveUrl: "https://drafranciskoller.com.br",
    status: "live",
    tags: ["Autoridade", "Mobile-First", "UI Editorial"],
  },
  {
    slug: "lah-essence",
    name: "Lah Essence",
    category: "Vitrine & E-commerce",
    description:
      "Vitrine digital e loja online de cristais e peças autorais com curadoria visual minimalista e gestão simplificada.",
    image: "/img/clients/covers/lah-essence.webp",
    liveUrl: "https://lahessence.com.br",
    status: "live",
    tags: ["Vitrine Digital", "E-commerce", "Branding"],
  },
  {
    slug: "alfa-fit",
    name: "Alfa Fit",
    category: "Sistema Web & SaaS",
    description:
      "Aplicação web sob medida para gestão operacional, controle de alunos e rotinas internas em nuvem.",
    image: "/img/clients/covers/alfa-fit.webp",
    liveUrl: "https://alfafit.com.br",
    status: "live",
    tags: ["Sistema SaaS", "Área Logada", "Gestão"],
  },
];
