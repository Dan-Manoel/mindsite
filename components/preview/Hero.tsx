import CommonLoadAnimation, {
  CommonLoadItem,
} from "@/components/animations/CommonLoadAnimation";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import TextScramble from "@/components/animations/TextScramble";
import SmoothAnchorLink from "@/components/common/SmoothAnchorLink";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";
import CommonCursorTrailTransparent, {
  CommonCursorTrailContent,
  CommonCursorTrailImage,
  CommonCursorTrailWrapper,
} from "@/components/animations/CommonCursorTrailTransparent";

export default function Hero() {
  return (
    <CommonLoadAnimation>
      <>
        <CommonCursorTrailTransparent
          as="div"
          className="mxd-section mxd-hero-section cursor-trail loading-wrap"
        >
          <CommonCursorTrailWrapper className="mxd-trail-transparent-wrapper">
            <CommonCursorTrailContent className="mxd-trail-transparent-content">
              <CommonCursorTrailImage
                index={0}
                className="mxd-trail-transparent-image"
                alt="MINDSITE Template Cursor Trail Image"
                src="/img/cursor-trail-transparent/01_trail.webp"
                width={400}
                height={521}
              />
              <CommonCursorTrailImage
                index={1}
                className="mxd-trail-transparent-image"
                alt="MINDSITE Template Cursor Trail Image"
                src="/img/cursor-trail-transparent/02_trail.webp"
                width={412}
                height={400}
              />
              <CommonCursorTrailImage
                index={2}
                className="mxd-trail-transparent-image"
                alt="MINDSITE Template Cursor Trail Image"
                src="/img/cursor-trail-transparent/03_trail.webp"
                width={485}
                height={400}
              />
              <CommonCursorTrailImage
                index={3}
                className="mxd-trail-transparent-image"
                alt="MINDSITE Template Cursor Trail Image"
                src="/img/cursor-trail-transparent/04_trail.webp"
                width={530}
                height={400}
              />
              <CommonCursorTrailImage
                index={4}
                className="mxd-trail-transparent-image"
                alt="MINDSITE Template Cursor Trail Image"
                src="/img/cursor-trail-transparent/05_trail.webp"
                width={400}
                height={520}
              />
              <CommonCursorTrailImage
                index={5}
                className="mxd-trail-transparent-image"
                alt="MINDSITE Template Cursor Trail Image"
                src="/img/cursor-trail-transparent/06_trail.webp"
                width={407}
                height={400}
              />
              <CommonCursorTrailImage
                index={6}
                className="mxd-trail-transparent-image"
                alt="MINDSITE Template Cursor Trail Image"
                src="/img/cursor-trail-transparent/07_trail.webp"
                width={400}
                height={480}
              />
              <CommonCursorTrailImage
                index={7}
                className="mxd-trail-transparent-image"
                alt="MINDSITE Template Cursor Trail Image"
                src="/img/cursor-trail-transparent/08_trail.webp"
                width={637}
                height={400}
              />
              <CommonCursorTrailImage
                index={8}
                className="mxd-trail-transparent-image"
                alt="MINDSITE Template Cursor Trail Image"
                src="/img/cursor-trail-transparent/09_trail.webp"
                width={400}
                height={992}
              />
            </CommonCursorTrailContent>
          </CommonCursorTrailWrapper>
          <div className="mxd-container grid-l-container">
            <div className="mxd-block">
              <div className="mxd-hero-landing">
                <div className="mxd-hero-landing__wrap">
                  <div className="mxd-hero-landing__headline mxd-grid-item">
                    <CommonLoadItem index={0}>
                      <div className="mxd-hero-landing__subtitle loading-item">
                        <SmoothAnchorLink
                          className="btn btn-line btn-line-permanent"
                          targetId="solucoes"
                        >
                          <TextScramble className="btn-caption mxd-scramble">
                            SOFTWARE HOUSE & AGÊNCIA DIGITAL
                          </TextScramble>
                        </SmoothAnchorLink>
                      </div>
                    </CommonLoadItem>
                    <div className="mxd-hero-landing__title">
                      <SmoothAnchorLink
                        targetId="demo"
                      >
                        <CommonAnimatedText
                          as="h1"
                          className="medium permanent loading-split"
                          animation="splitLinesLoad"
                        >
                          Faça seu trabalho se destacar.
                        </CommonAnimatedText>
                      </SmoothAnchorLink>
                    </div>
                    <CommonLoadItem index={1}>
                      <p
                        className="loading-item"
                        style={{
                          maxWidth: "720px",
                          margin: "2.2rem auto 0",
                          fontFamily: "var(--_font-default)",
                          fontSize: "clamp(1.55rem, 1.8vw, 2rem)",
                          lineHeight: 1.55,
                          color: "var(--t-bright)",
                          opacity: 0.9,
                          position: "relative",
                          zIndex: 20,
                        }}
                      >
                        Criamos sites de alta conversão, lojas virtuais,
                        aplicativos e sistemas sob medida — prontos para escalar
                        suas vendas e integrar com o que você já usa.
                      </p>
                    </CommonLoadItem>
                    <CommonLoadItem index={2}>
                      <div
                        className="loading-item"
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "1.6rem",
                          marginTop: "3.2rem",
                          position: "relative",
                          zIndex: 20,
                        }}
                      >
                        <TrackedWhatsAppLink
                          location="hero"
                          href="https://w.app/mindsite"
                          className="btn btn-default-icon btn-default-accent slide-right"
                        >
                          <TextScramble className="btn-caption mxd-scramble">
                            Solicitar Orçamento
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
                        <SmoothAnchorLink
                          targetId="demo"
                          className="btn btn-default-icon btn-default-outline slide-right"
                        >
                          <TextScramble className="btn-caption mxd-scramble">
                            Explorar Modelos ao Vivo ↓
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
                        </SmoothAnchorLink>
                      </div>
                    </CommonLoadItem>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </CommonCursorTrailTransparent>
      </>
    </CommonLoadAnimation>
  );
}
