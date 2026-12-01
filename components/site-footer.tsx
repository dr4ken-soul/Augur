"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { SignalRibbons } from "./signal-ribbons";

export function SiteFooter() {
  const [imageError, setImageError] = useState(false);
  return (
    <footer className="relative isolate z-10 overflow-hidden bg-[var(--bg-deep)]">
      <div className="footer-scene" aria-hidden="true">
        {!imageError ? <Image src="/design-references/reference-13-boundary-crossing.jpg" alt="" fill sizes="100vw" onError={() => setImageError(true)} /> : null}
        <SignalRibbons quiet />
      </div>
      <div className="colophon shell">
        <div className="colophon-links">
          <div><div className="font-[family-name:var(--font-heading)] text-lg tracking-[.14em]">AUGUR</div><p className="mt-2 max-w-md text-sm text-[var(--ink-muted)]">Status-first oracle protection. Evidence is shown only when observed. Live prevention and latency are not guaranteed.</p></div>
          <div><div className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Console</div><Link href="/activity">Activity</Link><Link href="/activity">Full trace</Link><Link href="/simulation">Simulation</Link></div>
          <div><div className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">Protocol</div><Link href="/integrate">Integrate</Link><a href="https://github.com/dr4ken-soul/Augur" target="_blank" rel="noreferrer">Source code</a><a href="https://dev.reactive.network/" target="_blank" rel="noreferrer">Reactive Omni docs</a></div>
        </div>
        <p className="mt-5 font-data text-xs text-[var(--ink-muted)]">Reference #13 is used with permission. AUGUR text remains until the user supplies the logo.</p>
      </div>
    </footer>
  );
}
