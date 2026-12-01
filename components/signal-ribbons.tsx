"use client";

import { useEffect, useRef } from "react";

export function SignalRibbons({ quiet = false }: { quiet?: boolean }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const update = (visible: boolean) => element.classList.toggle("ribbons-paused", !visible || document.hidden);
    const observer = new IntersectionObserver(([entry]) => update(entry.isIntersecting), { threshold: 0.01 });
    observer.observe(element);
    const visibility = () => update(true);
    document.addEventListener("visibilitychange", visibility);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", visibility); };
  }, []);
  return (
    <svg ref={ref} className="pointer-events-none absolute inset-0 z-0 h-full w-full" viewBox="0 0 1440 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id={quiet ? "quiet-cyan" : "cyan-stroke"} x1="0" x2="1"><stop stopColor="#173D4A" stopOpacity="0"/><stop offset=".48" stopColor="#73DCE6" stopOpacity={quiet ? .25 : .65}/><stop offset="1" stopColor="#73DCE6" stopOpacity="0"/></linearGradient>
        <linearGradient id={quiet ? "quiet-amber" : "amber-stroke"} x1="0" x2="1"><stop stopColor="#F2C46D" stopOpacity="0"/><stop offset=".52" stopColor="#F2C46D" stopOpacity={quiet ? .16 : .42}/><stop offset="1" stopColor="#F2C46D" stopOpacity="0"/></linearGradient>
        <radialGradient id="stage-shade"><stop stopColor="#07090B" stopOpacity=".92"/><stop offset=".75" stopColor="#07090B" stopOpacity=".35"/><stop offset="1" stopColor="#07090B" stopOpacity="0"/></radialGradient>
      </defs>
      <path className="ribbon-path slow" stroke={`url(#${quiet ? "quiet-cyan" : "cyan-stroke"})`} d="M-80 500 C220 570 250 170 520 220 S900 530 1530 90" />
      <path className="ribbon-path" stroke={`url(#${quiet ? "quiet-cyan" : "cyan-stroke"})`} d="M-100 130 C230 10 340 520 640 440 S1060 80 1510 250" />
      <path className="ribbon-path fast" stroke={`url(#${quiet ? "quiet-amber" : "amber-stroke"})`} d="M-50 390 C260 250 480 580 730 310 S1110 160 1500 410" />
      <path className="ribbon-path slow" stroke={`url(#${quiet ? "quiet-cyan" : "cyan-stroke"})`} d="M-40 560 C260 460 430 50 760 130 S1120 540 1490 500" />
      <path className="ribbon-highlight" stroke="#73DCE6" opacity={quiet ? .15 : .6} d="M-100 130 C230 10 340 520 640 440 S1060 80 1510 250" />
      <path className="ribbon-highlight ribbon-cross" stroke="#F2C46D" opacity={quiet ? .12 : .5} d="M-50 390 C260 250 480 580 730 310 S1110 160 1500 410" />
      {!quiet ? <ellipse cx="720" cy="280" rx="450" ry="250" fill="url(#stage-shade)" /> : null}
    </svg>
  );
}
