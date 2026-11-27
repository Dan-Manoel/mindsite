import Link from "next/link";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import { CommonScrollAnimated } from "@/components/animations/CommonScrollAnimated";
import TrackedWhatsAppLink from "@/components/common/TrackedWhatsAppLink";

const ArrowIcon = () => (
  <CommonScrollAnimated
    className="socials-list__arrow accent anim-uni-slide-down"
    as="div"
    animation="slideDownLine"
  >
    <i>
      <svg
        version="1.1"
        xmlns="http://www.w3.org/2000/svg"
        x="0px"
        y="0px"
        viewBox="0 0 18 18"
      >
        <path d="M18,0v14.4h-3.6V7.2h-3.6V3.6H3.6V0H18z M7.2,10.8h3.6V7.2H7.2C7.2,7.2,7.2,10.8,7.2,10.8z M3.6,14.4h3.6v-3.6H3.6V14.4z M0,18h3.6v-3.6H0V18z" />
      </svg>
    </i>
  </CommonScrollAnimated>
);

export default function Socials() {
  return (
    <>
      <div className="mxd-section bg-color-accent padding-top-title padding-bottom-default">
        <div className="mxd-container grid-l-container">
          {/* Block - Section Title & Socials Start */}
          <div className="mxd-block">
            <div className="container-fluid p-0">
              <div className="row g-0">
                <div className="col-12 col-xl-6 mxd-grid-item">
                  {/* section title */}
                  <div className="mxd-section-title">
                    <div className="mxd-section-title__title pre-grid-split-xl">
                      <CommonAnimatedText
                        as="h2"
                        className="mxd-split-lines accent"
                        animation="splitLines"
                      >
                        Conecte-se
                      </CommonAnimatedText>
                    </div>
                  </div>
                </div>
                <div className="col-12 col-xl-6 mxd-grid-item">
                  {/* socials list */}
                  <div className="mxd-socials-list">
                    {/* [01] WhatsApp Direto */}
                    <TrackedWhatsAppLink
                      location="contact_social"
                      className="socials-list__item no-margin slide-right-up"
                    >
                      <CommonScrollAnimated
                        className="socials-list__divider accent divider-top anim-uni-clip-in"
                        as="div"
                        animation="clipIn"
                      />
                      <div className="socials-list__info">
                        <CommonScrollAnimated
                          className="socials-list__number accent anim-uni-slide-down"
                          as="div"
                          animation="slideDownLine"
                        >
                          <span>[01]</span>
                        </CommonScrollAnimated>
                        <CommonScrollAnimated
                          className="socials-list__name accent anim-uni-slide-down"
                          as="div"
                          animation="slideDownLine"
                        >
                          <span>WhatsApp Direto</span>
                        </CommonScrollAnimated>
                      </div>
                      <ArrowIcon />
                      <CommonScrollAnimated
                        className="socials-list__divider accent divider-bottom anim-uni-clip-in"
                        as="div"
                        animation="clipIn"
                      />
                    </TrackedWhatsAppLink>

                    {/* [02] Projetos de Clientes */}
                    <Link
                      className="socials-list__item slide-right-up"
                      href="/works-grid"
                    >
                      <CommonScrollAnimated
                        className="socials-list__divider accent divider-top anim-uni-clip-in"
                        as="div"
                        animation="clipIn"
                      />
                      <div className="socials-list__info">
                        <CommonScrollAnimated
                          className="socials-list__number accent anim-uni-slide-down"
                          as="div"
                          animation="slideDownLine"
                        >
                          <span>[02]</span>
                        </CommonScrollAnimated>
                        <CommonScrollAnimated
                          className="socials-list__name accent anim-uni-slide-down"
                          as="div"
                          animation="slideDownLine"
                        >
                          <span>Projetos de Clientes</span>
                        </CommonScrollAnimated>
                      </div>
                      <ArrowIcon />
                      <CommonScrollAnimated
                        className="socials-list__divider accent divider-bottom anim-uni-clip-in"
                        as="div"
                        animation="clipIn"
                      />
                    </Link>

                    {/* [03] Modelos ao Vivo */}
                    <Link
                      className="socials-list__item slide-right-up"
                      href="/#demo"
                    >
                      <CommonScrollAnimated
                        className="socials-list__divider accent divider-top anim-uni-clip-in"
                        as="div"
                        animation="clipIn"
                      />
                      <div className="socials-list__info">
                        <CommonScrollAnimated
                          className="socials-list__number accent anim-uni-slide-down"
                          as="div"
                          animation="slideDownLine"
                        >
                          <span>[03]</span>
                        </CommonScrollAnimated>
                        <CommonScrollAnimated
                          className="socials-list__name accent anim-uni-slide-down"
                          as="div"
                          animation="slideDownLine"
                        >
                          <span>Modelos ao Vivo</span>
                        </CommonScrollAnimated>
                      </div>
                      <ArrowIcon />
                      <CommonScrollAnimated
                        className="socials-list__divider accent divider-bottom anim-uni-clip-in"
                        as="div"
                        animation="clipIn"
                      />
                    </Link>

                    {/* [04] Área do Cliente */}
                    <Link
                      className="socials-list__item slide-right-up"
                      href="/portal/dashboard"
                    >
                      <CommonScrollAnimated
                        className="socials-list__divider accent divider-top anim-uni-clip-in"
                        as="div"
                        animation="clipIn"
                      />
                      <div className="socials-list__info">
                        <CommonScrollAnimated
                          className="socials-list__number accent anim-uni-slide-down"
                          as="div"
                          animation="slideDownLine"
                        >
                          <span>[04]</span>
                        </CommonScrollAnimated>
                        <CommonScrollAnimated
                          className="socials-list__name accent anim-uni-slide-down"
                          as="div"
                          animation="slideDownLine"
                        >
                          <span>Área do Cliente</span>
                        </CommonScrollAnimated>
                      </div>
                      <ArrowIcon />
                      <CommonScrollAnimated
                        className="socials-list__divider accent divider-bottom anim-uni-clip-in"
                        as="div"
                        animation="clipIn"
                      />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {/* Block - Section Title & Socials End */}
        </div>
      </div>
    </>
  );
}
