"use client";

import Link from "next/link";
import Image from "next/image";
import { gsap } from "gsap";
import { useEffect, useRef } from "react";
import CommonLoadAnimation, {
  CommonLoadFade,
  CommonLoadItem,
} from "@/components/animations/CommonLoadAnimation";
import CommonAnimatedText from "@/components/animations/CommonAnimatedText";
import TextScramble from "@/components/animations/TextScramble";

export default function Hero() {
  const heroRootRef = useRef<HTMLDivElement | null>(null);
  const imageRefs = useRef<Array<HTMLImageElement | null>>([]);
  const pointerRef = useRef({ oldX: 0, oldY: 0, deltaX: 0, deltaY: 0 });
  const activeTimelinesRef = useRef<Set<gsap.core.Timeline>>(new Set());

  const handleHeroMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const pointer = pointerRef.current;
    pointer.deltaX = event.clientX - pointer.oldX;
    pointer.deltaY = event.clientY - pointer.oldY;
    pointer.oldX = event.clientX;
    pointer.oldY = event.clientY;
  };

  const handleObjectMouseEnter = (index: number) => {
    const image = imageRefs.current[index];
    if (!image) return;

    const { deltaX, deltaY } = pointerRef.current;
    const velocityX = gsap.utils.clamp(-1200, 1200, deltaX * 30);
    const velocityY = gsap.utils.clamp(-1200, 1200, deltaY * 30);
    const driftX = gsap.utils.clamp(-110, 110, velocityX * 0.13);
    const driftY = gsap.utils.clamp(-110, 110, velocityY * 0.13);

    // Prevent stacking abrupt tweens when hovering objects quickly.
    gsap.killTweensOf(image);

    const tl = gsap.timeline({
      defaults: { overwrite: "auto" },
      onComplete: () => {
        activeTimelinesRef.current.delete(tl);
        tl.kill();
      },
    });

    activeTimelinesRef.current.add(tl);
    tl.timeScale(1.05);

    tl.to(image, {
      x: `+=${driftX}`,
      y: `+=${driftY}`,
      duration: 0.18,
      ease: "power2.out",
    });

    tl.to(image, {
      x: 0,
      y: 0,
      duration: 1.05,
      ease: "expo.out",
    });

    tl.fromTo(
      image,
      { rotate: 0 },
      {
        duration: 0.55,
        rotate: (Math.random() - 0.5) * 18,
        yoyo: true,
        repeat: 1,
        ease: "sine.inOut",
      },
      "<",
    );
  };

  useEffect(() => {
    const timelines = activeTimelinesRef.current;
    return () => {
      timelines.forEach((timeline) => timeline.kill());
      timelines.clear();
    };
  }, []);

  return (
    <CommonLoadAnimation>
      <>
        <div className="mxd-section mxd-hero-section no-padding mxd-hero-fullheight-desktop loading-wrap">
          <div
            className="mxd-hero-07"
            ref={heroRootRef}
            onMouseMove={handleHeroMouseMove}
          >
            <div className="mxd-hero-07__wrap">
              {/* top group */}
              <div className="mxd-hero-07__top">
                <div className="mxd-hero-07__headline mxd-grid-item">
                  <CommonLoadItem index={0}>
                    <div className="mxd-hero-07__subtitle loading-item">
                      <Link
                        className="btn btn-line btn-line-default"
                        href="/contact"
                      >
                        <TextScramble className="btn-caption mxd-scramble">
                          Marina Costa · Vamos Conversar
                        </TextScramble>
                      </Link>
                    </div>
                  </CommonLoadItem>
                  <div className="mxd-hero-07__title">
                    <Link
                      className="active-cursor-accent"
                      data-cursor-text="Vamos Conversar"
                      href="/contact"
                    >
                      <CommonAnimatedText
                        as="h1"
                        className="small loading-split"
                        animation="splitLinesLoad"
                      >
                        Marina Costa — Designer digital
                        <br />
                        focada em produtos e experiências web em São Paulo
                      </CommonAnimatedText>
                    </Link>
                  </div>
                </div>
                <div className="mxd-hero-07__objects mxd-grid-item">
                  <CommonLoadItem index={1}>
                    <div
                      className="mxd-hero-07__object loading-item"
                      onMouseEnter={() => handleObjectMouseEnter(0)}
                    >
                      <Image
                        alt="Marina Costa — Objeto interativo 01"
                        src="/img/hero/600x600_01.webp"
                        width={600}
                        height={600}
                        ref={(el) => {
                          imageRefs.current[0] = el;
                        }}
                      />
                    </div>
                  </CommonLoadItem>
                  <CommonLoadItem index={2}>
                    <div
                      className="mxd-hero-07__object loading-item"
                      onMouseEnter={() => handleObjectMouseEnter(1)}
                    >
                      <Image
                        alt="Marina Costa — Objeto interativo 02"
                        src="/img/hero/600x600_02.webp"
                        width={600}
                        height={600}
                        ref={(el) => {
                          imageRefs.current[1] = el;
                        }}
                      />
                    </div>
                  </CommonLoadItem>
                  <CommonLoadItem index={3}>
                    <div
                      className="mxd-hero-07__object loading-item"
                      onMouseEnter={() => handleObjectMouseEnter(2)}
                    >
                      <Image
                        alt="Marina Costa — Objeto interativo 03"
                        src="/img/hero/600x600_03.webp"
                        width={600}
                        height={600}
                        ref={(el) => {
                          imageRefs.current[2] = el;
                        }}
                      />
                    </div>
                  </CommonLoadItem>
                  <CommonLoadItem index={4}>
                    <div
                      className="mxd-hero-07__object loading-item"
                      onMouseEnter={() => handleObjectMouseEnter(3)}
                    >
                      <Image
                        alt="Marina Costa — Objeto interativo 04"
                        src="/img/hero/600x600_04.webp"
                        width={600}
                        height={600}
                        ref={(el) => {
                          imageRefs.current[3] = el;
                        }}
                      />
                    </div>
                  </CommonLoadItem>
                  <CommonLoadItem index={5}>
                    <div
                      className="mxd-hero-07__object loading-item"
                      onMouseEnter={() => handleObjectMouseEnter(4)}
                    >
                      <Image
                        alt="Marina Costa — Objeto interativo 05"
                        src="/img/hero/600x600_05.webp"
                        width={600}
                        height={600}
                        ref={(el) => {
                          imageRefs.current[4] = el;
                        }}
                      />
                    </div>
                  </CommonLoadItem>
                </div>
              </div>
              {/* bottom group */}
              <CommonLoadFade index={0}>
                <div className="mxd-hero-07__bottom loading-fade">
                  <div className="mxd-grid-item d-flex justify-content-center">
                    <ul className="mxd-socials-line">
                      <li>
                        <Link
                          className="mxd-socials-line__link"
                          href="/works-grid"
                        >
                          <TextScramble className="mxd-scramble">
                            Projetos
                          </TextScramble>
                        </Link>
                      </li>
                      <li>
                        <Link
                          className="mxd-socials-line__link"
                          href="/services"
                        >
                          <TextScramble className="mxd-scramble">
                            Serviços
                          </TextScramble>
                        </Link>
                      </li>
                      <li>
                        <Link
                          className="mxd-socials-line__link"
                          href="/contact"
                        >
                          <TextScramble className="mxd-scramble">
                            Contato
                          </TextScramble>
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>
              </CommonLoadFade>
            </div>
          </div>
        </div>
      </>
    </CommonLoadAnimation>
  );
}
