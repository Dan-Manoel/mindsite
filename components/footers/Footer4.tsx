import Link from "next/link";
import BlurSection from "@/components/animations/BlurSection";
import CommonAnimatedText from "../animations/CommonAnimatedText";
import FooterBackToTop from "@/components/footers/FooterBackToTop";
import {
  MINDSITE_TEL_HREF,
  MINDSITE_WHATSAPP_DISPLAY,
} from "@/lib/whatsapp";
import {
  CommonScrollAnimated,
  CommonScrollAnimatedLink,
} from "@/components/animations/CommonScrollAnimated";

const FOOTER4_ECOSYSTEM_LINKS = [
  { number: "[01]", label: "Sobre Nós", href: "/about-us" },
  { number: "[02]", label: "Serviços", href: "/services" },
  { number: "[03]", label: "Projetos", href: "/works-grid" },
  { number: "[04]", label: "Blog", href: "/blog" },
  { number: "[05]", label: "Contato", href: "/contact" },
];

export default function Footer4({ name = "MindSite" }: { name?: string }) {
  return (
    <BlurSection as="footer" className="mxd-footer">
      <div className="mxd-container grid-l-container">
        {/* Footer Block - Navigation v2 Start */}
        <div className="mxd-block">
          <div className="container-fluid p-0">
            <div className="row g-0">
              <div className="col-12 col-xl-6 mxd-footer__item">
                <nav className="mxd-footer__nav02">
                  <div className="container-fluid p-0">
                    <div className="row g-0">
                      <div className="col-12 col-md-6 mxd-footer-nav02__item mxd-grid-item">
                        <div className="mxd-footer-nav02__block">
                          <div className="mxd-footer-nav02__title">
                            <CommonScrollAnimated
                              className="footer-data anim-uni-slide-down"
                              as="p"
                              animation="slideDownLine"
                            >
                              <span>/ Navegação</span>
                            </CommonScrollAnimated>
                          </div>
                          <div className="mxd-footer-nav02__list">
                            <ul>
                              <li>
                                <CommonScrollAnimatedLink
                                  className="anim-uni-slide-down"
                                  href="/"
                                  animation="slideDownLine"
                                >
                                  <span>Início</span>
                                </CommonScrollAnimatedLink>
                              </li>
                              <li>
                                <CommonScrollAnimatedLink
                                  className="anim-uni-slide-down"
                                  href="/about-us"
                                  animation="slideDownLine"
                                >
                                  <span>Sobre Nós</span>
                                </CommonScrollAnimatedLink>
                              </li>
                              <li>
                                <CommonScrollAnimatedLink
                                  className="anim-uni-slide-down"
                                  href="/works-grid"
                                  animation="slideDownLine"
                                >
                                  <span>Projetos</span>
                                </CommonScrollAnimatedLink>
                              </li>
                              <li>
                                <CommonScrollAnimatedLink
                                  className="anim-uni-slide-down"
                                  href="/services"
                                  animation="slideDownLine"
                                >
                                  <span>Serviços</span>
                                </CommonScrollAnimatedLink>
                              </li>
                              <li>
                                <CommonScrollAnimatedLink
                                  className="anim-uni-slide-down"
                                  href="/blog"
                                  animation="slideDownLine"
                                >
                                  <span>Blog</span>
                                </CommonScrollAnimatedLink>
                              </li>
                              <li>
                                <CommonScrollAnimatedLink
                                  className="anim-uni-slide-down"
                                  href="/contact"
                                  animation="slideDownLine"
                                >
                                  <span>Contato</span>
                                </CommonScrollAnimatedLink>
                              </li>
                            </ul>
                          </div>
                        </div>
                      </div>
                      <div className="col-12 col-md-6 mxd-footer-nav02__item mxd-grid-item">
                        <div className="mxd-footer-nav02__block">
                          <div className="mxd-footer-nav02__title">
                            <CommonScrollAnimated
                              className="footer-data anim-uni-slide-down"
                              as="p"
                              animation="slideDownLine"
                            >
                              <span>/ Contato</span>
                            </CommonScrollAnimated>
                          </div>
                          <div className="mxd-footer-nav02__list">
                            <ul>
                              <li>
                                <CommonScrollAnimated
                                  className="anim-uni-slide-down"
                                  href="mailto:contato@mindsite.com.br?subject=Contato%20pelo%20site"
                                  as="a"
                                  animation="slideDownLine"
                                >
                                  <span>contato@mindsite.com.br</span>
                                </CommonScrollAnimated>
                              </li>
                              <li>
                                <CommonScrollAnimated
                                  className="anim-uni-slide-down"
                                  href={MINDSITE_TEL_HREF}
                                  as="a"
                                  animation="slideDownLine"
                                >
                                  <span>{MINDSITE_WHATSAPP_DISPLAY}</span>
                                </CommonScrollAnimated>
                              </li>
                            </ul>
                          </div>
                        </div>
                        <div className="mxd-footer-nav02__block">
                          <div className="mxd-footer-nav02__title">
                            <CommonScrollAnimated
                              className="footer-data anim-uni-slide-down"
                              as="p"
                              animation="slideDownLine"
                            >
                              <span>/ Informações</span>
                            </CommonScrollAnimated>
                          </div>
                          <div className="mxd-footer-nav02__list">
                            <ul>
                              <li>
                                <CommonScrollAnimatedLink
                                  className="anim-uni-slide-down"
                                  href="/pricing"
                                  animation="slideDownLine"
                                >
                                  <span>Planos</span>
                                </CommonScrollAnimatedLink>
                              </li>
                              <li>
                                <CommonScrollAnimatedLink
                                  className="anim-uni-slide-down"
                                  href="/faq"
                                  animation="slideDownLine"
                                >
                                  <span>Perguntas Frequentes</span>
                                </CommonScrollAnimatedLink>
                              </li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </nav>
              </div>
              <div className="col-12 col-xl-6 mxd-footer__item mxd-grid-item">
                <div className="mxd-footer__socials-list">
                  <div className="container-fluid p-0">
                    <div className="row g-0">
                      <div className="col-12 mxd-footer-nav02__item">
                        <div className="mxd-footer-nav02__block">
                          <div className="mxd-footer-nav02__title">
                            <CommonScrollAnimated
                              className="footer-data anim-uni-slide-down"
                              as="p"
                              animation="slideDownLine"
                            >
                              <span>/ Ecossistema</span>
                            </CommonScrollAnimated>
                          </div>
                          <div className="mxd-footer-nav02__list">
                            {FOOTER4_ECOSYSTEM_LINKS.map((item) => (
                              <Link
                                key={item.href}
                                className="socials-list__item slide-right-up"
                                href={item.href}
                              >
                                <CommonScrollAnimated
                                  className="socials-list__divider divider-top anim-uni-clip-in"
                                  as="div"
                                  animation="clipIn"
                                />
                                <div className="socials-list__info">
                                  <CommonScrollAnimated
                                    className="socials-list__number anim-uni-slide-down"
                                    as="div"
                                    animation="slideDownLine"
                                  >
                                    <span>{item.number}</span>
                                  </CommonScrollAnimated>
                                  <CommonScrollAnimated
                                    className="socials-list__name anim-uni-slide-down"
                                    as="div"
                                    animation="slideDownLine"
                                  >
                                    <span>{item.label}</span>
                                  </CommonScrollAnimated>
                                </div>
                                <CommonScrollAnimated
                                  className="socials-list__arrow anim-uni-slide-down"
                                  as="div"
                                  animation="slideDownLine"
                                >
                                  <i>
                                    <svg
                                      version="1.1"
                                      xmlns="http://www.w3.org/2000/svg"
                                      viewBox="0 0 18 18"
                                    >
                                      <path d="M18,0v14.4h-3.6V7.2h-3.6V3.6H3.6V0H18z M7.2,10.8h3.6V7.2H7.2C7.2,7.2,7.2,10.8,7.2,10.8z M3.6,14.4h3.6v-3.6H3.6V14.4z M0,18h3.6v-3.6H0V18z" />
                                    </svg>
                                  </i>
                                </CommonScrollAnimated>
                                <CommonScrollAnimated
                                  className="socials-list__divider divider-bottom anim-uni-clip-in"
                                  as="div"
                                  animation="clipIn"
                                />
                              </Link>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Footer Block - Navigation v2 End */}

        {/* Footer Block - Controls Start */}
        <div className="mxd-block">
          <div className="container-fluid p-0">
            <div className="row g-0">
              <div className="col-12 col-xl-6 mxd-footer__item" />
              <div className="col-12 col-xl-6 mxd-footer__item mxd-grid-item">
                <div className="mxd-footer__controls-middle">
                  <CommonScrollAnimated
                    className="anim-uni-slide-down"
                    as="div"
                    animation="slideDownLine"
                  >
                    <FooterBackToTop />
                  </CommonScrollAnimated>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Footer Block - Controls End */}

        {/* Footer Block - Fullwidth Text Start */}
        <div className="mxd-block" style={{ paddingTop: "2.5rem" }}>
          <div
            className="mxd-footer__fw-mark mxd-grid-item"
            style={{ overflow: "visible", paddingTop: "1.5rem" }}
          >
            <div className="fw-mark__wrap" style={{ overflow: "visible" }}>
              <div
                className="fw-mark__content"
                style={{ lineHeight: "1.15", paddingTop: "0.5rem" }}
              >
                <CommonAnimatedText
                  as="span"
                  className="anim-uni-chars"
                  animation="animChars"
                >
                  {name}
                </CommonAnimatedText>
              </div>
            </div>
          </div>
        </div>
        {/* Footer Block - Fullwidth Text End */}

        {/* Footer Block - Data Start */}
        <div className="mxd-block">
          <div className="mxd-footer__data">
            <div className="container-fluid p-0">
              <div className="row g-0">
                <div className="col-12 col-xl-6 mxd-footer__item mxd-grid-item">
                  <CommonScrollAnimated
                    className="mxd-footer__data-item anim-uni-fade-in"
                    as="div"
                    animation="fadeIn"
                  >
                    <p className="footer-data">
                      <span>
                        Copyright {name}. Todos os direitos reservados
                      </span>
                    </p>
                  </CommonScrollAnimated>
                </div>
                <div className="col-12 col-xl-6 mxd-footer__item">
                  <div className="container-fluid p-0">
                    <div className="row g-0">
                      <div className="col-12 col-xl-6 mxd-grid-item">
                        <CommonScrollAnimated
                          className="mxd-footer__data-item anim-uni-fade-in"
                          as="div"
                          animation="fadeIn"
                        />
                      </div>
                      <div className="col-12 col-xl-6 mxd-grid-item">
                        <CommonScrollAnimated
                          className="mxd-footer__data-item anim-uni-fade-in justify-end"
                          as="div"
                          animation="fadeIn"
                        >
                          <p className="footer-data">
                            <span>©{new Date().getFullYear()}</span>
                          </p>
                        </CommonScrollAnimated>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Footer Block - Data End */}
      </div>
    </BlurSection>
  );
}
