import Link from "next/link";
import BlurSection from "@/components/animations/BlurSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";

export default function WorksGridCTA() {
  return (
    <BlurSection className="mxd-section padding-top-title padding-bottom-default">
      <div className="mxd-container grid-l-container">
        <div className="mxd-block">
          <div className="mxd-demo-cta">
            <CommonScrollAnimated
              className="mxd-demo-cta__caption anim-uni-in-up"
              as="div"
              animation="inUp"
            >
              <TrackedWhatsAppLink
                location="works_grid"
                className="active-cursor-accent"
                data-cursor-text="Falar Agora"
                href="https://w.app/mindsite"
              >
                <CommonAnimatedText
                  as="h2"
                  className="mxd-split-lines"
                  animation="splitLines"
                >
                  Quer ver o seu projeto nesta vitrine?
                </CommonAnimatedText>
              </TrackedWhatsAppLink>
              <p
                style={{
                  maxWidth: "680px",
                  margin: "2rem auto 0",
                  fontFamily: "var(--_font-default)",
                  fontSize: "1.6rem",
                  lineHeight: 1.6,
                  color: "var(--t-medium)",
                  textAlign: "center",
                }}
              >
                Conte o que sua empresa precisa no WhatsApp e receba uma
                proposta sob medida — ou teste nossos modelos prontos ao vivo
                para acelerar o lançamento.
              </p>
            </CommonScrollAnimated>

            <CommonScrollAnimated
              className="mxd-demo-cta__btn anim-uni-in-up"
              as="div"
              animation="inUp"
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                alignItems: "center",
                gap: "1.6rem",
              }}
            >
              <TrackedWhatsAppLink
                location="works_grid"
                className="btn btn-default-icon btn-default-icon-large btn-default-accent slide-right"
                href="https://w.app/mindsite"
              >
                <TextScramble className="btn-caption mxd-scramble">
                  Falar no WhatsApp
                </TextScramble>
                <i className="btn-icon">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    version="1.1"
                    viewBox="0 0 18 18"
                  >
                    <path d="M18,0v14.4h-3.6V7.2h-3.6V3.6H3.6V0H18z M7.2,10.8h3.6V7.2H7.2C7.2,7.2,7.2,10.8,7.2,10.8z M3.6,14.4h3.6v-3.6H3.6V14.4z M0,18h3.6v-3.6H0V18z" />
                  </svg>
                </i>
              </TrackedWhatsAppLink>

              <Link
                className="btn btn-default-icon btn-default-icon-large btn-default-outline slide-right"
                href="/#demo"
              >
                <TextScramble className="btn-caption mxd-scramble">
                  Explorar Modelos Prontos
                </TextScramble>
                <i className="btn-icon">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    version="1.1"
                    viewBox="0 0 18 18"
                  >
                    <path d="M10.8,0v3.6h-3.6V0h3.6ZM14.4,10.8h3.6v-3.6h-3.6v-3.6h-3.6v3.6H0v3.6h10.8v3.6h3.6v-3.6ZM10.8,14.4h-3.6v3.6h3.6v-3.6Z" />
                  </svg>
                </i>
              </Link>
            </CommonScrollAnimated>
          </div>
        </div>
      </div>
    </BlurSection>
  );
}
