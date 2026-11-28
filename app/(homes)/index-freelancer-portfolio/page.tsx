import Footer2 from "@/components/footers/Footer2";
import { Metadata } from "next";
import Hero from "@/components/homes/index-freelancer-portfolio/Hero";
import About from "@/components/homes/index-freelancer-portfolio/About";
import ProjectsList from "@/components/homes/index-freelancer-portfolio/ProjectsList";
import DividerStickyImages from "@/components/animations/DividerStickyImages";
import BlogPreview from "@/components/homes/index-freelancer-portfolio/BlogPreview";
import CTA from "@/components/homes/index-freelancer-portfolio/CTA";
export const metadata: Metadata = {
  title: "Portfólio Freelancer | MindSite",
  description:
    "Modelo demonstrativo da MindSite com tipografia editorial, animações fluidas e foco em conversão, pronto para personalizar para sua marca ou consultoria.",
};
export default function IndexFreelancerPortfolioPage() {
  return (
    <>
      <>
        <Hero />
        <About />
        <ProjectsList />
        <DividerStickyImages ctaHref="/about-us" ctaLabel="Nosso Processo" />
        <BlogPreview />
        <CTA />
      </>
      <Footer2 name="MindSite" />
    </>
  );
}
