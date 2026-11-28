import Footer4 from "@/components/footers/Footer4";
import { Metadata } from "next";
import Hero from "@/components/homes/index-web-developer/Hero";
import ParallaxDividerImage from "@/components/homes/index-web-developer/ParallaxDividerImage";
import ProjectsGrid from "@/components/homes/index-web-developer/ProjectsGrid";
import AboutProcess from "@/components/homes/index-web-developer/AboutProcess";
import DividerStickyCaption from "@/components/animations/DividerStickyCaption";
import ParallaxDividerVideo from "@/components/homes/index-web-developer/ParallaxDividerVideo";
import BlogPreview from "@/components/homes/index-web-developer/BlogPreview";
import CTAWithMarquee from "@/components/homes/index-web-developer/CTAWithMarquee";
export const metadata: Metadata = {
  title: "Lucas Ferreira — Engenheiro Full Stack | MindSite",
  description:
    "Portfólio de Lucas Ferreira, engenheiro full stack especializado em Next.js, TypeScript, APIs e sistemas web escaláveis.",
};
export default function IndexWebDeveloperPage() {
  return (
    <>
      <>
        <Hero />
        <ParallaxDividerImage />
        <ProjectsGrid />
        <AboutProcess />
        <DividerStickyCaption
          topCtaLabel="Explorar"
          topCtaHref="/services"
          captionCursorText="Especialidades"
          captionHref="/services"
        >
          De <span>arquitetura sólida</span> a{" "}
          <span>código de alta performance</span> — engenharia pensada para escalar.
        </DividerStickyCaption>
        <ParallaxDividerVideo />
        <BlogPreview />
        <CTAWithMarquee />
      </>
      <Footer4 name="Lucas Ferreira" />
    </>
  );
}
