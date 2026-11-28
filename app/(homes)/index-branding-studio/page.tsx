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
  title: "MindSite | Estúdio Criativo",
  description:
    "Modelo demonstrativo da MindSite para estúdios de branding e empresas que buscam identidade marcante, rolagem suave e vitrine interativa personalizável.",
  openGraph: {
    title: "MindSite | Estúdio Criativo",
    description:
      "Modelo demonstrativo da MindSite para estúdios de branding e empresas que buscam identidade marcante, rolagem suave e vitrine interativa personalizável.",
    images: [
      {
        url: "/img/logo_og.webp",
        width: 1599,
        height: 715,
        alt: "MindSite | Estúdio Criativo",
        type: "image/webp",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "MindSite | Estúdio Criativo",
    description:
      "Modelo demonstrativo da MindSite para estúdios de branding e empresas que buscam identidade marcante, rolagem suave e vitrine interativa personalizável.",
    images: [
      {
        url: "/img/logo_og.webp",
        width: 1599,
        height: 715,
        alt: "MindSite | Estúdio Criativo",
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
        Modelo MindSite pensado para{" "}
        <span>posicionamento de marca</span> &amp; <span>presença digital sob medida</span>
      </DividerStickyCaption>
      <DividerStickyImages ctaHref="/services" ctaLabel="Processo" />
      <SplitDescription />
      <ParallaxDivider />
      <BlogPreview />
      <CTAWithMarquee />
      <Footer2 name="MindSite" />
    </>
  );
}
