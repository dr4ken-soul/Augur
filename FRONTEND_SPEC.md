# Augur — Frontend specification

> **PROPOSED FINAL SPECIFICATION — USER REVIEW REQUIRED.** Gates 1–9 and the section-style map are approved; detailed values below are proposed for review, not permission to code. No app build or deployment until the user approves the final documents. Actual data, trained model, network integration, security and latency remain unverified. Resolve discrepancies with `GATE_DECISIONS.md` by asking the user; do not implement the former premature draft.

## 1. Product and identity

Augur is a public, responsive, status-first console for an opt-in oracle-protection workflow. Protocol teams inspect assessment, freshness, trace and settings; judges inspect actual testnet evidence. Primary journey: read state → inspect chart and recent evidence → open a trace → optionally run a clearly labelled simulation or integrate a protocol. Public reading is wallet-free; transactions require a compatible connected wallet and appropriate on-chain authority.

**Fingerprint:** Signal Console; centred Signal Stage, flowing luminous paths and steel data surfaces; Sora display / Inter interface / IBM Plex Mono data; cinematic decorative flow separated from immediate real-state updates; connected evidence rather than repeated dashboard cards. Dials: design variance 7/10, motion 6/10, visual density 8/10. Trend is subordinate to the task. Compare monochrome and artwork-free composition against the supplied Elide/Veto screenshots: centred status, asymmetric chart/assessment, connected evidence, investigation path and scene-to-colophon footer must differ structurally from their left-copy/right-panel hero, paired buttons and sparse footer.

## 2. Route and composition map

| Route/section | Approved type | Lead and reading path | Interaction |
|---|---|---|---|
| `/` hero | **Signal Stage**: scene-setting hero + operations overview | centred status → freshness → compact evidence cue | decorative coded ribbons; no invented hero logo or still |
| `/` chart | **Luminous instrument** + layered console | wide price chart/evidence lane → compact assessment rail | event selection, accessible data table |
| `/` recent evidence | spotlight + short vertical trail | latest relevant available event → further real events → Activity | open preview or trace; don't duplicate as distinct evidence |
| `/activity` | connected event trail / browse → detail | filters → chronological events | event opens preview without losing list state |
| `/activity/[event]` | stage overview + vertical evidence | origin → Reactive → destination summary → actual evidence | explorer links only for available verified hashes |
| `/simulation` | guided stages + task workbench | understand → prepare → run → verify | stage rail beside active content; no forced decorative wizard |
| `/integrate` | integration field guide + interactive explorer | compatibility → selectable connection path → verified implementation → management | accessible text alternative; role-scoped configuration |
| Footer | Signal-return / closing scene | full-bleed #13 crossing → quieter colophon | reveal without withholding links |

Recipe names refer to descriptive mappings in supplied `COMPOSITION_RECIPES.md`, not copied layouts. No generic hero + feature cards + testimonial + CTA page is required. A future agent must inspect the actual references and adhere to the selection in `SIGNAL_RIBBON_RESEARCH.md`.

## 3. Exact starting tokens and recipes

**Framework decision:** React + Next.js + Tailwind; pin compatible versions after technical verification. Classes below use Tailwind arbitrary values when necessary; define semantic CSS variables once so the tokens are not duplicated in components. Values beyond the user-approved starting palette/type scale are design proposals for final review.

```css
:root {
  --bg-deep:#07090B; --bg-base:#0A0D10; --panel:#101A1D; --raised:#162327;
  --ink:#F0F4F5; --ink-soft:#C6D2D6; --ink-muted:#8B9BA1;
  --cyan:#73DCE6; --amber:#F2C46D; --error:#FF929A;
  --line:rgba(198,210,214,.18); --line-strong:rgba(198,210,214,.36);
  --font-heading:'Sora',sans-serif; --font-body:'Inter',sans-serif;
  --font-data:'IBM Plex Mono',monospace;
  --motion-ease:cubic-bezier(.22,.61,.36,1);
}
```

Fonts: body 16px/1.6 Inter 400; controls 14px/1.4 Inter 500; Sora 500 status `text-[32px] leading-[1.12] md:text-[48px]`, page heading `text-[28px] leading-[1.16] md:text-[36px]`, section `text-[20px] leading-[1.25] md:text-[24px]`; data IBM Plex Mono `text-[16px] md:text-[18px]` and metadata `text-[12px] leading-[1.4]`. Metadata is never the only accessible representation of essential text. Test font loading and licence; local font files may be used only if included in the actual repo.

| Element | Proposed exact Tailwind class recipe |
|---|---|
| Shell | `mx-auto w-[min(100%-2rem,1280px)] md:w-[min(100%-3rem,1280px)]` |
| Page | `min-h-screen bg-[var(--bg-deep)] text-[var(--ink)]` |
| Section rhythm | `py-12 md:py-16 lg:py-20` |
| Main panel | `rounded-[18px] border border-[var(--line)] bg-[var(--panel)] p-5 md:p-6` |
| Secondary surface | `rounded-[12px] border border-[var(--line)] bg-[var(--raised)] p-4` |
| Primary button | `inline-flex min-h-11 items-center justify-center gap-2 rounded-[12px] bg-[var(--cyan)] px-4 py-2 text-sm font-medium text-[var(--bg-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cyan)] disabled:cursor-not-allowed disabled:opacity-60` |
| Secondary button | `inline-flex min-h-11 items-center justify-center gap-2 rounded-[12px] border border-[var(--line-strong)] bg-transparent px-4 py-2 text-sm text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cyan)]` |
| Input | `min-h-11 w-full rounded-[10px] border border-[var(--line-strong)] bg-[var(--bg-base)] px-3 text-[16px] text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cyan)]` |
| Data label | `font-[family-name:var(--font-data)] text-[12px] leading-[1.4] text-[var(--ink-muted)]` |
| Connected timeline | `relative border-l border-[var(--line-strong)] pl-6` with non-colour-only labelled markers; no decoration intercepting input |

Proposed radii 18px main, 12px secondary, 10px input and 999px capsule combine precision with softer rounding; actual focus contrast, text on accent buttons and translucent borders must be tested in context. Solid text/accent pairs against deep/panel/raised were calculated over 4.5:1; this does not establish contrast for imagery, alpha layers or disabled controls.

### Additional component recipes and visual assets

| Element | Proposed exact classes / behaviour |
|---|---|
| Stage eyebrow | `font-[family-name:var(--font-data)] text-[12px] uppercase tracking-[0.14em] text-[var(--ink-muted)]` |
| Main status | `font-[family-name:var(--font-heading)] text-[32px] font-medium leading-[1.12] tracking-[-0.03em] md:text-[48px]` |
| Status label | `inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] px-3 py-1 text-[14px] text-[var(--ink-soft)]` plus visible state text and a non-colour cue |
| Event spotlight | `rounded-[18px] border border-[var(--line-strong)] bg-[var(--raised)] p-5 md:p-6`; never duplicate the same event as a second record |
| Chart body | `relative min-h-[18rem] overflow-hidden rounded-[14px] bg-[var(--bg-base)] md:min-h-[22rem]`; SVG/canvas axis scaling remains mathematically accurate |
| Evidence lane | `relative mt-4 min-h-11 border-t border-[var(--line)] pt-3` sharing the chart's time scale; interactive markers are actual labelled buttons |
| Filter strip | `flex flex-wrap items-end gap-3`; each filter has persistent label and reset; collapse/reflow without clipping |
| Stage summary | `grid grid-cols-1 gap-3 md:grid-cols-3`; stage item `rounded-[12px] border border-[var(--line)] bg-[var(--panel)] p-4` |
| Stage rail | `flex flex-col gap-2 border-l border-[var(--line)] pl-4`; active entry uses `aria-current=step` and a text label, not colour only |
| Active work area | `min-w-0 rounded-[18px] border border-[var(--line)] bg-[var(--panel)] p-5 md:p-6` |
| Integration path | `grid grid-cols-1 gap-3 md:grid-cols-3`; each node is a labelled `min-h-11` button. Use text to describe connectors and a conventional ordered-list alternative |
| Settings group | `space-y-4 border-t border-[var(--line)] py-6 first:border-t-0`; controls `grid gap-4 md:grid-cols-2`, recovery gets its own heading and clear condition |
| Context notice | `rounded-[12px] border border-[var(--line-strong)] bg-[var(--raised)] p-4 text-sm`; title, explanation and next action remain visible after transient messages |
| Colophon links | `min-h-11 inline-flex items-center text-sm text-[var(--ink-soft)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cyan)]` |

**Asset briefs:** hero is original coded SVG paths with luminous blue/cyan strands and restrained warm/orange crossing inspired by #8/#10/#13, not a literal photo or traced third-party text. Reserve a protected centre for status; let paths travel around/beneath it with slow separate phases, avoid a single mirrored loop. Footer is the actual #13 still, full-bleed and blended, with coded ribbons quieter than the hero. Keep links outside the brightest crossing; choose focal-position/crop by checking real portrait and wide layouts. No stock image, invented logo, 3D value axis or generated faux UI.

**Required copy examples:** `Monitoring`, `Warning`, `Action pending`, `Pause confirmed`, `Action unconfirmed`, `Data unavailable`, `Last verified`, `View full trace`, `Connect wallet`, `Simulation`, `Resume protocol`. Copy appears only when the relevant state or action is actually valid. Empty examples: `No observations available` and `No matching events`; explanation and retry action accompany actionable errors. Normal text does not contain fabricated claims or metrics.

## 4. Layering, navigation and interaction

Root scene establishes `isolation:isolate`. Within it: `z-0` decorative background (pointer-events none); `z-10` content; `z-20` contextual chart marks; fixed status/navigation `z-40`; dropdown `z-50`; mobile sheet/backdrop `z-[70]`; wallet/confirmation dialog `z-[80]`; urgent live-region presentation `z-[90]`. Portals should escape section stacking contexts. Only one modal focus trap owns focus; Escape closes topmost, focus returns to trigger, body scroll unlocks. Status announcements use appropriate polite/assertive live regions and cannot be colour-only.

Desktop capsule: `fixed left-1/2 top-4 z-40 -translate-x-1/2 rounded-full border border-[var(--line-strong)] bg-[var(--bg-base)]/90 px-3 py-2 backdrop-blur-md`; AUGUR text until user supplies logo, labelled navigation disclosure and wallet. Hide on downward scroll; restore on upward, at top, on keyboard focus, and whenever menu is open. Mobile includes wallet in navigation sheet; 44px minimum touch targets, Escape and visible close, focus return; no hover-only actions. A persistent labelled protocol status must remain visible independently of a hidden capsule, without obscuring content or focused controls. Public routes render without wallet.

## 5. Screen recipes

### Overview: Signal Stage and data
- Hero `relative isolate min-h-[30rem] overflow-hidden md:min-h-[36rem]`; centred content `relative z-10 mx-auto flex max-w-[48rem] flex-col items-center justify-center px-4 text-center`. Status is real text, never delayed by animation; source and last verified time remain clear. Keep contrast-safe content region and cursor/focus access. Coded ribbons are illustrative, not real prices. Avoid a fabricated green 'safe' badge. Loading, monitoring, warning, pending, confirmed paused, failed/unconfirmed and stale/unavailable must be distinct.
- Chart/rail wrapper `grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]`. Mobile proposed reading order: status and freshness, chart with event selection, assessment, recent evidence. Chart surface minimum height `min-h-[18rem] md:min-h-[22rem]`; use axes, units, time range, source and freshness; no false flatline for paused/frozen or missing feed. Keep actual price line crisp; restrained cyan light, subtle grid; labelled evidence lane uses same time axis. Group crowded markers accessibly. Tap/keyboard selection shows detail below chart with trace link. Offer table/text alternative with equivalent prices, timestamps, gaps and events. 3D may decorate surroundings but not alter plotted geometry.
- Assessment rail displays actual available model version, assessment, threshold context and timestamps, with explicit unavailable/warm-up/invalid data; no invented scores. Recent evidence highlights the latest relevant available event and lists other actual recent events; disclose selection rule, link to `/activity`, provide empty and unavailable states.

### Activity and event details
- Filters apply only to indexed fields; form labels, selection state, loading, zero results, reset and error/retry must exist. Proposed `flex flex-wrap gap-3` filter row; `space-y-0` connected event list; each item `relative min-h-11 py-4 pl-6` with time/state/summary and visible link. No fabricated events.
- Preview panel: on desktop fixed right `z-[70] w-[min(32rem,100vw)]`; on mobile bottom sheet `fixed inset-x-0 bottom-0 z-[70] max-h-[85dvh] overflow-y-auto rounded-t-[20px]`; accessible dialog semantics, close, Escape, focus trap/return and scroll access. Includes status, available hashes and `View full trace`; retain filter/sort/scroll on return.
- Detail route is directly shareable; summary `grid grid-cols-1 gap-3 md:grid-cols-3` for origin/Reactive/destination; detailed vertical trail beneath. Expected stage may be not observed, pending or unavailable; summary and trail derive from one canonical record. Copy/explorer links only for existing valid identifiers. Use separate observed elapsed vs chain timestamp labels.

### Simulation
- `grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]`: rail always shows understand, prepare, run, verify; active working area uses main panel. On mobile show vertical rail above active area. Show scope and exclusions, network, role, funding/cost where known, prerequisites, explicit wallet approval and current tx lifecycle. Nonprivileged context remains readable. Run disabled only for explained real prerequisite; rejection/failure recoverable. Verify provides labelled simulation evidence; never interpret a request as a confirmed pause. Preserve input and history when safe.

### Integrate and management
- Public guide: compatibility → labelled selectable protocol/monitor/destination connection path → verified interface requirements/examples → role-scoped workspace. `grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]` for path/details, stack mobile. Buttons indicate selected state and update details from one canonical selection; arrow-key handling only if using a proper tabs pattern; always offer a linear text equivalent. No invented ABI, address or universal integration claim.
- Management groups: protocol/permissions, model/threshold, stale/retry, separate recovery. Show current confirmed values, selected account/network, role and availability. Review old/new values before wallet confirmation; prevent repeated submission; display rejected, pending, confirmed, failed and unknown states. Resume only after confirmed pause and correct role; show current/stale/unavailable evidence, never read Reactive state synchronously from a different chain by assumption.

### Footer
- `relative isolate overflow-hidden bg-[var(--bg-deep)]` full-bleed still `design-references/reference-13-boundary-crossing.jpg`, quiet coded ribbons and colophon. Proposed art region `min-h-[22rem] md:min-h-[28rem]`; image `absolute inset-0 h-full w-full object-cover` with initial crop `object-[50%_59%]` adjusted and reviewed per viewport. Use gradient blending to background, avoid stretching; test visible crossing, links and contrast on portrait/landscape. Place links in quiet colophon below scene while image field continues; `grid gap-8 md:grid-cols-[2fr_1fr_1fr]`. Show links immediately, never trap scroll; reduced-motion/no-JS/image-error yields usable static footer.

## 6. Motion, rendering, accessibility

SVG + CSS/WAAPI baseline. Independent decorative ribbon cycles 16–24s; highlight follows path 7–10s; crossing glow 6–8s; entrance 0.5–0.8s without blocking content; actual trace emphasis 0.3–0.5s with status text immediate. Proposed easing `var(--motion-ease)`. `prefers-reduced-motion` supplies static or gentler equivalents, not a global ban for normal users. Pause offscreen and in hidden tabs; clean up observers, timelines, event listeners, canvases and WebGL contexts. If Motion, chart or 3D packages are genuinely needed, evaluate, install and configure after authorisation. WebGL is optional, with non-WebGL fallback; do not distort prices.

Semantic landmarks, one H1 per page, visible focus, accessible names, non-colour status, labelled controls, text/table charts, logical reading order, keyboard/no-JS access where applicable, 200% zoom/reflow and 44px targets. Functional controls use **Google Material Icons Outlined**, standard stylesheet or equivalent tested self-hosting, with accessible names and text fallback on font failure. No invented logo/favicon; user will provide logo.

## 7. Assets and agent handoff

Exact filenames: `reference-10-ribbon-relationship.jpg` (#10 warm/cool ribbon relationship, contains third-party text; do not remove markings); `reference-08-signal-strands.jpg` (#8 cyan strand inspiration); `reference-13-boundary-crossing.jpg` (#13 footer still, user confirmed permission). Find them in an actual committed repo under `design-references/` or inspect chat attachments by exact name; if neither exists ask user. Workspace copies are not proof of GitHub publication. See `SIGNAL_RIBBON_RESEARCH.md` and `ASSET_BRIEF.md`.

## 8. Review and acceptance

Required before build: user approves these exact proposed classes, section details and other final documents. Afterwards test responsive widths, keyboard and screen readers, reduced motion, contrast on actual layers, slow/missing fonts/assets, hidden-tab cleanup, no page-wide overflow, state fidelity, wallet rejections and on-chain evidence. Compare actual Augur monochrome against Elide/Veto, not only a reusable prompt. All live claims require real evidence. See `APP_BLUEPRINT.md` and `BUILD_GUIDE.md` for contract/data and verification details.
