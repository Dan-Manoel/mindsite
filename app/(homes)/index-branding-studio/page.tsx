import Footer2 from "@/components/footers/Footer2";
import { Metadata } from "next";
import Hero from "@/components/homes/index-branding-studio/Hero";
import ProtectsStack from "@/components/homes/index-branding-studio/ProtectsStack";
import DividerStickyCaption from "@/components/animations/DividerStickyCaption";
import DividerStickyImages from "@/components/animations/DividerStickyImages";
import SplitDescription from "@/components/homes/index-branding-studio/SplitDescription";
import ParallaxDivider from "@/components/homes/index-branding-studio/ParallaxDivider";
import BlogPreview from "@/components/homes/index-branding-studio/BlogPreview";
import CTAWithMarquee from "@/components/homes/index-branding-studio/CTAWithMarquee";
export const metadata: Metadata = {
  title: "Atelier Kroma — Estúdio de Branding | MindSite",
  description:
    "Atelier Kroma é um estúdio boutique especializado em identidade visual, posicionamento estratégico e sistemas de marca.",
  openGraph: {
    title: "Atelier Kroma — Estúdio de Branding | MindSite",
    description:
      "Atelier Kroma é um estúdio boutique especializado em identidade visual, posicionamento estratégico e sistemas de marca.",
    images: [
      {
        url: "/img/logo_og.webp",
        width: 1599,
        height: 715,
        alt: "Atelier Kroma — Estúdio de Branding",
        type: "image/webp",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Atelier Kroma — Estúdio de Branding | MindSite",
    description:
      "Atelier Kroma é um estúdio boutique especializado em identidade visual, posicionamento estratégico e sistemas de marca.",
    images: [
      {
        url: "/img/logo_og.webp",
        width: 1599,
        height: 715,
        alt: "Atelier Kroma — Estúdio de Branding",
      },
    ],
  },
};
export default function IndexBrandingStudioPage() {
  return (
    <>
      <Hero />
      <ProtectsStack />
      <DividerStickyCaption
        topCtaLabel="Serviços"
        topCtaHref="/services"
        captionCursorText={"O Que\u00a0Fazemos"}
        captionHref="/services"
      >
        Atelier Kroma — estúdio boutique especializado em{" "}
        <span>identidade visual</span> &amp; <span>sistemas de marca</span>
      </DividerStickyCaption>
      <DividerStickyImages ctaHref="/services" ctaLabel="Processo" />
      <SplitDescription />
      <ParallaxDivider />
      <BlogPreview />
      <CTAWithMarquee />
      <Footer2 name="Atelier Kroma" />
    </>
  );
}
