import Footer2 from "@/components/footers/Footer2";
import { Metadata } from "next";
import Hero from "@/components/homes/index-freelancer-portfolio/Hero";
import About from "@/components/homes/index-freelancer-portfolio/About";
import ProjectsList from "@/components/homes/index-freelancer-portfolio/ProjectsList";
import DividerStickyImages from "@/components/animations/DividerStickyImages";
import BlogPreview from "@/components/homes/index-freelancer-portfolio/BlogPreview";
import CTA from "@/components/homes/index-freelancer-portfolio/CTA";
export const metadata: Metadata = {
  title: "Rafael Mendes | Designer & Desenvolvedor Web Independente",
  description:
    "Portfólio de Rafael Mendes — Designer e Desenvolvedor Web Independente em São Paulo, especializado em sites autorais e landing pages de alta conversão.",
};
export default function IndexFreelancerPortfolioPage() {
  return (
    <>
      <>
        <Hero />
        <About />
        <ProjectsList />
        <DividerStickyImages ctaHref="/about-us" ctaLabel="Minha Abordagem" />
        <BlogPreview />
        <CTA />
      </>
      <Footer2 name="Rafael Mendes" />
    </>
  );
}
