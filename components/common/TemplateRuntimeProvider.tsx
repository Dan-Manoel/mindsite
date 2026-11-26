"use client";

import "lenis/dist/lenis.css";

import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { useViewportHeight } from "@/hooks/useViewportHeight";
import { LenisContext } from "@/components/common/LenisContext";
import BlurScrollRoot from "@/components/animations/BlurScrollRoot";
import { CursorProvider } from "@/components/cursor/CursorContext";
import CustomCursor from "@/components/cursor/CustomCursor";

gsap.registerPlugin(ScrollTrigger, CustomEase);
CustomEase.create("hop", ".87, 0, .13, 1");
CustomEase.create("common", ".23, .65, .74, 1.09");
CustomEase.create("custom", ".23, .65, .74, 1.09");

let pageTransitionRevealCompleted = false;

function scheduleHashScroll(lenisInstance: Lenis | null): () => void {
  let rafId = 0;
  let timerId = 0;

  if (typeof window === "undefined") {
    return () => {};
  }

  const rawHash = window.location.hash;
  if (!rawHash || rawHash.length <= 1) {
    return () => {};
  }

  let targetId = rawHash.slice(1);
  try {
    targetId = decodeURIComponent(targetId);
  } catch {
    // Mantém o identificador bruto caso o hash não seja URI-encoded
  }

  rafId = requestAnimationFrame(() => {
    timerId = window.setTimeout(() => {
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      ScrollTrigger.refresh();

      if (lenisInstance) {
        lenisInstance.scrollTo(targetEl, { offset: 0 });
      } else {
        targetEl.scrollIntoView({ behavior: "smooth" });
      }
    }, 140);
  });

  return () => {
    cancelAnimationFrame(rafId);
    clearTimeout(timerId);
  };
}

export default function TemplateRuntimeProvider({
  children,
}: {
  children: ReactNode;
}) {
  useViewportHeight();
  const pathname = usePathname();

  const pageTransitionRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const isFirstPathRef = useRef(true);

  useEffect(() => {
    const transitionEl = pageTransitionRef.current;
    let transitionTween: gsap.core.Tween | null = null;
    let transitionRafId: number;
    let safetyTimerId: number;

    if (transitionEl) {
      // Garantir que a animação (e cálculos GSAP) rodem apenas após a hidratação
      transitionRafId = requestAnimationFrame(() => {
        if (pageTransitionRevealCompleted) {
          gsap.set(transitionEl, { yPercent: -100, display: "none" });
        } else {
          pageTransitionRevealCompleted = true;
          transitionTween = gsap.to(transitionEl, {
            yPercent: -100,
            duration: 0.7,
            ease: "hop",
            onComplete: () => {
              gsap.set(transitionEl, { display: "none" });
            },
          });
        }
      });

      // Safety net: garante que o overlay seja removido mesmo se o GSAP
      // falhar silenciosamente no mobile (problemas de hidratação/dvh).
      safetyTimerId = window.setTimeout(() => {
        if (transitionEl && getComputedStyle(transitionEl).display !== "none") {
          gsap.set(transitionEl, { yPercent: -100, display: "none" });
        }
      }, 2000);
    }

    const instance = new Lenis();
    lenisRef.current = instance;
    instance.on("scroll", ScrollTrigger.update);

    ScrollTrigger.scrollerProxy(document.documentElement, {
      scrollTop(value) {
        const l = lenisRef.current;
        if (!l) {
          if (arguments.length) {
            window.scrollTo(0, value as number);
          }
          return window.pageYOffset || document.documentElement.scrollTop;
        }
        if (arguments.length) {
          l.scrollTo(value ?? 0, { immediate: true });
        }
        return l.scroll;
      },
      getBoundingClientRect() {
        return {
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        };
      },
      pinType: document.documentElement.style.transform ? "transform" : "fixed",
    });

    const prevScrollTriggerDefaults = (
      ScrollTrigger.defaults as unknown as () => ScrollTrigger.StaticVars
    )();
    ScrollTrigger.defaults({
      ...prevScrollTriggerDefaults,
      scroller: document.documentElement,
    });

    const tickerFn = (time: number) => {
      instance.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const lenisStateRafId = requestAnimationFrame(() => {
      setLenis(instance);
    });

    const rafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh(true);
    });

    void document.fonts.ready.then(() => ScrollTrigger.refresh());

    const onResize = () => ScrollTrigger.refresh();
    window.addEventListener("resize", onResize);

    const onPageShow = (event: PageTransitionEvent) => {
      const navEntry = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      const isBackForward = navEntry?.type === "back_forward";
      if (event.persisted || isBackForward) {
        const el = pageTransitionRef.current;
        if (el) gsap.set(el, { yPercent: -100, display: "none" });
      }
    };
    window.addEventListener("pageshow", onPageShow);
    const prevScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";

    let cleanupInitialHashScroll = scheduleHashScroll(instance);
    const onHashChange = () => {
      cleanupInitialHashScroll();
      cleanupInitialHashScroll = scheduleHashScroll(lenisRef.current);
    };
    window.addEventListener("hashchange", onHashChange);

    return () => {
      cleanupInitialHashScroll();
      window.removeEventListener("hashchange", onHashChange);
      transitionTween?.kill();
      cancelAnimationFrame(transitionRafId);
      clearTimeout(safetyTimerId);
      cancelAnimationFrame(lenisStateRafId);
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pageshow", onPageShow);
      window.history.scrollRestoration = prevScrollRestoration;
      ScrollTrigger.getAll().forEach((st) => st.kill());
      ScrollTrigger.defaults(prevScrollTriggerDefaults);
      lenisRef.current = null;
      gsap.ticker.remove(tickerFn);
      instance.destroy();
    };
  }, []);

  useLayoutEffect(() => {
    if (isFirstPathRef.current) {
      isFirstPathRef.current = false;
      return;
    }

    const l = lenisRef.current;
    const hasHash =
      typeof window !== "undefined" &&
      window.location.hash &&
      window.location.hash.length > 1;

    if (hasHash) {
      const cleanupHashScroll = scheduleHashScroll(l);
      return () => {
        cleanupHashScroll();
      };
    }

    if (l) {
      l.scrollTo(0, { immediate: true, force: true });
    } else {
      window.scrollTo(0, 0);
    }

    const refreshRafId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(refreshRafId);
    };
  }, [pathname]);

  return (
    <LenisContext.Provider value={lenis}>
      <CursorProvider>
        <BlurScrollRoot>
          <div
            ref={pageTransitionRef}
            className="mxd-page-transition"
            aria-hidden
          />
          <CustomCursor />
          {children}
        </BlurScrollRoot>
      </CursorProvider>
    </LenisContext.Provider>
  );
}
