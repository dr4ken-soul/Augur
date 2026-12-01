"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MaterialIcon } from "./material-icon";
import { WalletButton } from "./wallet-button";

const links = [
  { href: "/", label: "Overview" },
  { href: "/activity", label: "Activity" },
  { href: "/simulation", label: "Simulation" },
  { href: "/integrate", label: "Integrate" },
];

export function SiteNav() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let previous = window.scrollY;
    const onScroll = () => {
      const current = window.scrollY;
      setVisible(current < 24 || current < previous || open);
      previous = current;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusable = () => Array.from(sheet.current?.querySelectorAll<HTMLElement>('a,button:not([disabled])') ?? []);
    focusable()[0]?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
      if (event.key === "Tab") {
        const items = focusable();
        const first = items[0], last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKey); };
  }, [open]);
  return (
    <>
      <header onFocusCapture={() => setVisible(true)} className={`fixed left-1/2 top-4 z-40 w-[min(100%-1rem,58rem)] -translate-x-1/2 transition-transform ${visible || open ? "" : "-translate-y-[180%]"}`}>
        <div className="flex items-center justify-between rounded-full border border-[var(--line-strong)] bg-[var(--bg-base)]/90 px-3 py-2 backdrop-blur-md">
          <Link href="/" className="flex min-h-11 items-center px-2 font-[family-name:var(--font-heading)] text-sm font-semibold tracking-[.18em]">AUGUR</Link>
          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {links.map((link) => <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined} className="flex min-h-11 items-center rounded-full px-3 text-sm text-[var(--ink-soft)] aria-[current=page]:bg-[var(--raised)] aria-[current=page]:text-[var(--cyan)]">{link.label}</Link>)}
          </nav>
          <div className="hidden md:block"><WalletButton /></div>
          <button ref={trigger} className="button-secondary md:hidden" aria-expanded={open} aria-controls="mobile-navigation" aria-label="Open navigation menu" onClick={() => setOpen(true)}><MaterialIcon name="menu" />Menu</button>
        </div>
      </header>
      {open ? (
        <>
          <button className="modal-backdrop md:hidden" aria-label="Close navigation backdrop" onClick={() => { setOpen(false); trigger.current?.focus(); }} />
          <div ref={sheet} id="mobile-navigation" role="dialog" aria-modal="true" aria-label="Navigation" className="modal-panel p-5 md:hidden">
            <div className="mb-6 flex items-center justify-between"><span className="font-[family-name:var(--font-heading)] tracking-[.18em]">AUGUR</span><button className="button-secondary" onClick={() => { setOpen(false); trigger.current?.focus(); }}><MaterialIcon name="close" />Close</button></div>
            <nav aria-label="Mobile primary" className="flex flex-col gap-2">
              {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setOpen(false)} aria-current={pathname === link.href ? "page" : undefined} className="flex min-h-11 items-center rounded-[10px] px-3 text-lg aria-[current=page]:bg-[var(--raised)] aria-[current=page]:text-[var(--cyan)]">{link.label}</Link>)}
            </nav>
            <div className="mt-6 border-t border-[var(--line)] pt-6"><WalletButton /></div>
          </div>
        </>
      ) : null}
    </>
  );
}
