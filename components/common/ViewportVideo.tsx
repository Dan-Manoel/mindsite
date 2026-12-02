"use client";

import { useEffect, useRef, type CSSProperties } from "react";

export interface ViewportVideoProps {
  videoWebm?: string;
  videoMp4?: string;
  poster?: string;
  className?: string;
  style?: CSSProperties;
  threshold?: number;
  rootMargin?: string;
}

export default function ViewportVideo({
  videoWebm,
  videoMp4,
  poster,
  className,
  style,
  threshold = 0.15,
  rootMargin = "80px 0px",
}: ViewportVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let isInViewport = false;

    const prefersReducedMotion = () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const tryPlay = () => {
      if (document.hidden || prefersReducedMotion()) return;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // Ignora silenciosamente bloqueios de autoplay (ex: Modo Pouca Energia no iOS)
        });
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        video.pause();
      } else if (isInViewport) {
        tryPlay();
      }
    };

    let observer: IntersectionObserver | null = null;

    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (!entry) return;
          isInViewport = entry.isIntersecting;
          if (entry.isIntersecting) {
            tryPlay();
          } else {
            video.pause();
          }
        },
        { threshold, rootMargin }
      );
      observer.observe(video);
    } else {
      isInViewport = true;
      tryPlay();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      video.pause();
    };
  }, [threshold, rootMargin, videoWebm, videoMp4]);

  return (
    <video
      ref={videoRef}
      loop
      muted
      playsInline
      preload={poster ? "none" : "metadata"}
      poster={poster}
      className={className}
      style={{
        ...(poster
          ? {
              backgroundImage: `url("${poster}")`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : {}),
        ...style,
      }}
    >
      {videoWebm && <source src={videoWebm} type="video/webm" />}
      {videoMp4 && <source src={videoMp4} type="video/mp4" />}
    </video>
  );
}
