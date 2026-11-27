import { Metadata } from "next";
import InnerHeadline from "@/components/other-pages/about-us/InnerHeadline";
import ParallaxDividerImage from "@/components/other-pages/about-us/ParallaxDividerImage";
import Process from "@/components/other-pages/about-us/Process";
import DoubleMarqueeDivider from "@/components/other-pages/about-us/DoubleMarqueeDivider";
import ParallaxDividerImage2 from "@/components/other-pages/about-us/ParallaxDividerImage2";
import Approach from "@/components/other-pages/about-us/Approach";
import BlogPreview from "@/components/other-pages/about-us/BlogPreview";
import CTAWithMarquee from "@/components/other-pages/about-us/CTAWithMarquee";

export const metadata: Metadata = {
  title: "Sobre Nós | MindSite",
  description:
    "A infraestrutura que o seu negócio precisa para escalar. Descubra como a MindSite otimiza seu ecossistema digital do início ao fim.",
};

export default function AboutUsPage() {
  return (
    <>
      <InnerHeadline />
      <ParallaxDividerImage />
      <Process />
      <DoubleMarqueeDivider />
      <ParallaxDividerImage2 />
      <Approach />
      <BlogPreview />
      <CTAWithMarquee />
    </>
  );
}
