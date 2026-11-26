import Image from "next/image";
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
          {/* Elementos 3D flutuantes sutis nas bordas laterais (desktop >= 992px, atrás da tipografia e do cursor trail) */}
          <div
            className="mxd-hero-float mxd-hero-float--left"
            aria-hidden="true"
          >
            <Image
              className="mxd-move-slow"
              alt=""
              src="/img/demo/01_comp-img.webp"
              width={540}
              height={540}
              priority
            />
          </div>
          <div
            className="mxd-hero-float mxd-hero-float--right"
            aria-hidden="true"
          >
            <Image
              className="mxd-move"
              alt=""
              src="/img/demo/planet-01.webp"
              width={400}
              height={404}
              priority
            />
          </div>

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
                            [ SOFTWARE HOUSE &amp; AGÊNCIA DIGITAL ]
                          </TextScramble>
                        </SmoothAnchorLink>
                      </div>
                    </CommonLoadItem>
                    <div className="mxd-hero-landing__title">
                      <SmoothAnchorLink targetId="demo">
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
                      <div className="loading-item mxd-hero-editorial-actions">
                        <TrackedWhatsAppLink
                          location="hero"
                          href="https://w.app/mindsite"
                          className="mxd-hero-editorial-link"
                        >
                          <span
                            className="mxd-hero-editorial-dot"
                            aria-hidden="true"
                          />
                          <TextScramble className="mxd-scramble">
                            Solicitar Orçamento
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
                        <SmoothAnchorLink
                          targetId="demo"
                          className="mxd-hero-editorial-link mxd-hero-editorial-link--secondary"
                        >
                          <TextScramble className="mxd-scramble">
                            Explorar Modelos ao Vivo
                          </TextScramble>
                          <span
                            className="mxd-hero-editorial-arrow mxd-hero-editorial-arrow--down"
                            aria-hidden="true"
                          >
                            ↓
                          </span>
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
