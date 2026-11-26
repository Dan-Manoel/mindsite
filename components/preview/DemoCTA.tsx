import BlurSection from "@/components/animations/BlurSection";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import TextScramble from "@/components/animations/TextScramble";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";
import Link from "next/link";
export default function DemoCTA() {
  return (
    <>
      <BlurSection id="purchase" className="mxd-section padding-top-title">
        <div className="mxd-container grid-l-container">
          {/* Block - Demo CTA Start */}
          <div className="mxd-block">
            <div className="mxd-demo-cta">
              <CommonScrollAnimated
                className="mxd-demo-cta__caption anim-uni-in-up"
                as="div"
                animation="inUp"
              >
                <TrackedWhatsAppLink
                  location="cta_final"
                  className="active-cursor-accent"
                  data-cursor-text="Falar Agora"
                  href="https://w.app/mindsite"
                >
                  <CommonAnimatedText
                    as="h2"
                    className="mxd-split-lines"
                    animation="splitLines"
                  >
                    Pronto para tirar seu site ou sistema do papel?
                  </CommonAnimatedText>
                </TrackedWhatsAppLink>
                <p
                  style={{
                    maxWidth: "700px",
                    margin: "2rem auto 0",
                    fontFamily: "var(--_font-default)",
                    fontSize: "1.6rem",
                    lineHeight: 1.6,
                    color: "var(--t-medium)",
                    textAlign: "center",
                  }}
                >
                  Conte o que você precisa no WhatsApp e receba uma proposta
                  clara — seja a partir de um modelo da vitrine ou um projeto
                  100% personalizado.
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
                  location="cta_final"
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
                  href="/pricing"
                >
                  <TextScramble className="btn-caption mxd-scramble">
                    Ver Planos e Preços
                  </TextScramble>
                  <i className="btn-icon">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      version="1.1"
                      viewBox="0 0 18 18"
                    >
                      <path d="M3.1,15.6h2.4v2.4h-2.4v-2.4ZM10.2,18h2.4v-2.4h-2.4v2.4ZM14.9,4.7H5.5V0H.8v2.4h2.4v11.8h9.4v-2.4h-7.1v-4.7h9.4v2.4h2.4v-4.7h-2.4ZM12.5,11.8h2.4v-2.4h-2.4v2.4Z" />
                    </svg>
                  </i>
                </Link>
              </CommonScrollAnimated>
            </div>
          </div>
          {/* Block - Demo CTA End */}
        </div>
      </BlurSection>
    </>
  );
}
