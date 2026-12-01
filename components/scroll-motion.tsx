"use client";

import { useEffect } from "react";

export function ScrollMotion() {
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduced.matches) return;
    const animations = new Map<Element, Animation>();
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const element = entry.target;
        if (entry.isIntersecting) {
          visible.add(element);
          let animation = animations.get(element);
          if (!animation) {
            const trace = element.getAttribute("data-reveal") === "trace";
            animation = element.animate(
              [
                { opacity: 0, transform: trace ? "translateX(10px)" : "translateY(22px)" },
                { opacity: 1, transform: "translate(0, 0)" },
              ],
              { duration: trace ? 420 : 650, easing: "cubic-bezier(.22,.61,.36,1)", fill: "both" },
            );
            animations.set(element, animation);
          }
          if (!document.hidden) animation.play();
        } else {
          visible.delete(element);
          animations.get(element)?.pause();
        }
      }
    }, { threshold: 0.12, rootMargin: "0px 0px -4% 0px" });
    const register = () => document.querySelectorAll("[data-reveal]").forEach((element) => observer.observe(element));
    register();
    const mutations = new MutationObserver(register);
    mutations.observe(document.body, { childList: true, subtree: true });

    let frame = 0;
    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    const update = () => {
      frame = 0;
      if (document.hidden) return;
      const hero = document.querySelector<HTMLElement>(".signal-stage");
      if (hero) {
        const rect = hero.getBoundingClientRect();
        hero.style.setProperty("--scroll-progress", clamp(-rect.top / Math.max(1, rect.height * 0.85)).toFixed(4));
      }
      const footer = document.querySelector<HTMLElement>("[data-footer-scene]");
      if (footer) {
        const rect = footer.getBoundingClientRect();
        footer.style.setProperty("--footer-progress", clamp((window.innerHeight - rect.top) / Math.max(1, window.innerHeight + rect.height)).toFixed(4));
      }
    };
    const request = () => {
      if (!frame && !document.hidden) frame = requestAnimationFrame(update);
    };
    const visibility = () => {
      if (document.hidden) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        animations.forEach((animation) => animation.pause());
      } else {
        visible.forEach((element) => animations.get(element)?.play());
        request();
      }
    };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    document.addEventListener("visibilitychange", visibility);
    update();
    return () => {
      observer.disconnect();
      mutations.disconnect();
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      document.removeEventListener("visibilitychange", visibility);
      if (frame) cancelAnimationFrame(frame);
      animations.forEach((animation) => animation.cancel());
    };
  }, []);
  return null;
}
