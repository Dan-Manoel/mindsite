import Footer3 from "@/components/footers/Footer3";
import { Metadata } from "next";
import Hero from "@/components/homes/index-digital-agency/Hero";
import AboutProcess from "@/components/homes/index-digital-agency/AboutProcess";
import ProjectsShowcase from "@/components/homes/index-digital-agency/ProjectsShowcase";
import ServicesList from "@/components/homes/index-digital-agency/ServicesList";
import ParallaxDividerVideo from "@/components/homes/index-digital-agency/ParallaxDividerVideo";
import TestimonialsSticky from "@/components/homes/index-digital-agency/TestimonialsSticky";
import ParallaxDividerImage from "@/components/homes/index-digital-agency/ParallaxDividerImage";
import BlogPreview from "@/components/homes/index-digital-agency/BlogPreview";
import Divider from "@/components/homes/index-digital-agency/Divider";
export const metadata: Metadata = {
  title: "Pulso Digital | Agência Digital de Performance, Design e Engenharia Web",
  description:
    "Pulso Digital — agência digital focada em design de alta conversão, performance web e engenharia de produtos digitais.",
};
export default function IndexDigitalAgencyPage() {
  return (
    <>
      <>
        <Hero />
        <AboutProcess />
        <ProjectsShowcase />
        <ServicesList />
        <ParallaxDividerVideo />
        <TestimonialsSticky />
        <ParallaxDividerImage />
        <BlogPreview />
        <Divider />
      </>
      <Footer3 name="Pulso Digital" />
    </>
  );
}
