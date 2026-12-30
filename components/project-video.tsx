"use client";

import { useEffect, useRef } from "react";

export function ProjectVideo({ src, poster, autoPlayAfter }: { src: string; poster?: string; autoPlayAfter?: number }) {
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.src = src;
    const timer = autoPlayAfter === undefined ? undefined : window.setTimeout(() => {
      if (!element.paused || element.currentTime > 0) return; // the visitor already pressed play
      element.play().catch((error: DOMException) => {
        if (error.name !== "NotAllowedError") return;
        element.muted = true; // sound is blocked without a recent click: play silently, the player keeps its sound button
        element.play().catch(() => {});
      });
    }, autoPlayAfter);
    return () => {
      window.clearTimeout(timer);
      element.pause();
      element.removeAttribute("src");
      element.load();
    };
  }, [src, autoPlayAfter]);

  return <video ref={video} controls playsInline preload="none" poster={poster}>
    브라우저가 영상을 지원하지 않습니다.
  </video>;
}
