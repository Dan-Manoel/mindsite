import Link from "next/link";
import BlurSection from "@/components/animations/BlurSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";

export default function WorksGridCTA() {
  return (
    <BlurSection className="mxd-section mxd-works-cta-section">
      <div className="mxd-container grid-l-container">
        <div className="mxd-block">
          <div className="mxd-works-cta">
            <CommonScrollAnimated
              className="mxd-demo-cta__caption anim-uni-in-up"
              as="div"
              animation="inUp"
            >
              <TrackedWhatsAppLink
                location="works_grid"
                className="active-cursor-accent"
                data-cursor-text="Falar Agora"
              >
                <CommonAnimatedText
                  as="h2"
                  className="mxd-split-lines"
                  animation="splitLines"
                >
                  Quer ver o seu projeto nesta vitrine?
                </CommonAnimatedText>
              </TrackedWhatsAppLink>
              <p className="mxd-works-cta__descr">
                Conte o que sua empresa precisa no WhatsApp e receba uma
                proposta sob medida — ou teste nossos modelos prontos ao vivo
                para acelerar o lançamento.
              </p>
            </CommonScrollAnimated>

            <CommonScrollAnimated
              className="anim-uni-in-up mxd-hero-editorial-actions mxd-works-cta__actions"
              as="div"
              animation="inUp"
            >
              <TrackedWhatsAppLink
                location="works_grid"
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
                href="/#demo"
                className="mxd-hero-editorial-link mxd-hero-editorial-link--secondary"
              >
                <TextScramble className="mxd-scramble">
                  Explorar Modelos Prontos
                </TextScramble>
                <span
                  className="mxd-hero-editorial-arrow mxd-hero-editorial-arrow--down"
                  aria-hidden="true"
                >
                  ↓
                </span>
              </Link>
            </CommonScrollAnimated>
          </div>
        </div>
      </div>
    </BlurSection>
  );
}
