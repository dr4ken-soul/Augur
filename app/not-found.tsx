import Link from "next/link";

export default function NotFound() {
  return <div className="shell py-16"><div className="main-panel mx-auto max-w-2xl"><p className="font-data text-xs uppercase tracking-[.14em] text-[var(--ink-muted)]">404 / unavailable</p><h1 className="mt-3 font-[family-name:var(--font-heading)] text-3xl">No matching route</h1><p className="mt-3 text-[var(--ink-soft)]">This page or evidence record does not exist.</p><Link className="button-primary mt-6" href="/">Return to overview</Link></div></div>;
}
