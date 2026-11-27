import Link from "next/link";
import BlurSection from "@/components/animations/BlurSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";

export default function ServicesCTA() {
  return (
    <BlurSection className="mxd-section mxd-services-cta-section">
      <div className="mxd-container grid-l-container">
        <div className="mxd-block">
          <div className="mxd-services-cta">
            <CommonScrollAnimated
              className="mxd-demo-cta__caption anim-uni-in-up"
              as="div"
              animation="inUp"
            >
              <CommonAnimatedText
                as="h2"
                className="mxd-split-lines mxd-services-cta__title"
                animation="splitLines"
              >
                Qual dessas soluções faz mais sentido para o seu momento?
              </CommonAnimatedText>
              <p className="mxd-services-cta__descr">
                Fale direto com a MindSite no WhatsApp para receber um
                diagnóstico rápido e um orçamento sob medida.
              </p>
            </CommonScrollAnimated>

            <CommonScrollAnimated
              className="anim-uni-in-up mxd-hero-editorial-actions mxd-services-cta__actions"
              as="div"
              animation="inUp"
            >
              <TrackedWhatsAppLink
                location="services_cta"
                className="mxd-hero-editorial-link"
              >
                <span className="mxd-hero-editorial-dot" aria-hidden="true" />
                <TextScramble className="mxd-scramble">
                  Falar no WhatsApp
                </TextScramble>
                <span
                  className="mxd-hero-editorial-arrow mxd-hero-editorial-arrow--diag"
                  aria-hidden="true"
                >
                  ↗
                </span>
              </TrackedWhatsAppLink>

              <span
                className="mxd-hero-editorial-divider"
                aria-hidden="true"
              />

              <Link
                href="/pricing"
                className="mxd-hero-editorial-link mxd-hero-editorial-link--secondary"
              >
                <TextScramble className="mxd-scramble">
                  Ver Planos e Preços
                </TextScramble>
                <span
                  className="mxd-hero-editorial-arrow mxd-hero-editorial-arrow--right"
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            </CommonScrollAnimated>
          </div>
        </div>
      </div>
    </BlurSection>
  );
}
