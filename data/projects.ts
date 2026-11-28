import type { ProjectShowcaseItem, ProjectStackItem } from "@/types/project";

const brandingCommonTags = ["Branding", "Direção de Arte", "Identidade", "Estratégia"];
const agencyCommonTags = ["Estratégia", "Branding", "Web", "Performance"];
const designerCommonTags = ["UI/UX", "Produto Digital", "Design System", "Protótipo"];

export const brandingStudioProjects: ProjectStackItem[] = [
  {
    title: "Identidade visual para plataforma digital",
    imageSrc: "/img/works/showcase-stack/pr03.webp",
    imageAlt: "Prévia de identidade visual para plataforma digital",
    imageWidth: 1920,
    imageHeight: 1180,
    tags: brandingCommonTags,
  },
  {
    title: "Conceito de aplicativo interativo",
    imageSrc: "/img/works/showcase-stack/pr02.webp",
    imageAlt: "Prévia de conceito de aplicativo interativo",
    imageWidth: 2200,
    imageHeight: 1240,
    tags: brandingCommonTags,
  },
  {
    title: "Coleção de ilustrações editoriais",
    imageSrc: "/img/works/showcase-stack/pr01.webp",
    imageAlt: "Prévia de coleção de ilustrações editoriais",
    imageWidth: 1920,
    imageHeight: 1180,
    tags: brandingCommonTags,
  },
  {
    title: "Reposicionamento de estúdio criativo",
    imageSrc: "/img/works/showcase-stack/pr04.webp",
    imageAlt: "Prévia de reposicionamento de estúdio criativo",
    imageWidth: 1920,
    imageHeight: 1180,
    coverClassName: "cover-darken",
    tags: brandingCommonTags,
  },
];

export const digitalAgencyProjectsShowcase: ProjectShowcaseItem[] = [
  {
    titleLines: ["Ecossistema", "de Marca"],
    bgImageSrc: "/img/works/1920x1280_pr01.webp",
    cardImageSrc: "/img/works/700x700_pr01.webp",
    cardImageAlt: "Prévia de projeto de ecossistema de marca",
    cursorText: "Ver Projeto",
    href: "/works-grid",
    tags: agencyCommonTags,
  },
  {
    titleLines: ["Plataforma", "Digital"],
    bgImageSrc: "/img/works/1920x1280_pr02.webp",
    cardImageSrc: "/img/works/700x700_pr02.webp",
    cardImageAlt: "Prévia de plataforma digital sob medida",
    cursorText: "Ver Projeto",
    href: "/works-grid",
    tags: ["UI/UX", "Desenvolvimento", "Marca", "Web App"],
  },
  {
    titleLines: ["Campanha", "Interativa"],
    bgImageSrc: "/img/works/1920x1280_pr03.webp",
    cardImageSrc: "/img/works/700x700_pr03.webp",
    cardImageAlt: "Prévia de campanha digital interativa",
    cursorText: "Ver Projeto",
    href: "/works-grid",
    tags: agencyCommonTags,
  },
];

export const digitalDesignerProjectsShowcase: ProjectShowcaseItem[] = [
  {
    titleLines: ["Design", "System"],
    bgImageSrc: "/img/works/1920x1280_pr01.webp",
    cardImageSrc: "/img/works/700x700_pr01.webp",
    cardImageAlt: "Prévia de design system para produto digital",
    cursorText: "Ver Projeto",
    href: "/works-grid",
    tags: designerCommonTags,
  },
  {
    titleLines: ["Produto", "Interativo"],
    bgImageSrc: "/img/works/1920x1280_pr02.webp",
    cardImageSrc: "/img/works/700x700_pr02.webp",
    cardImageAlt: "Prévia de interface de produto interativo",
    cursorText: "Ver Projeto",
    href: "/works-grid",
    tags: ["UI/UX", "Mobile App", "Interação", "Web App"],
  },
  {
    titleLines: ["Experiência", "Editorial"],
    bgImageSrc: "/img/works/1920x1280_pr03.webp",
    cardImageSrc: "/img/works/700x700_pr03.webp",
    cardImageAlt: "Prévia de experiência web editorial",
    cursorText: "Ver Projeto",
    href: "/works-grid",
    tags: designerCommonTags,
  },
];
