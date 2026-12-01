# Augur — Agent instructions

> **USER REVIEW HOLD.** This is a proposed final handoff. Do not write application code, deploy or call the product complete until the user approves the final specification documents. Approved planning decisions do not constitute build authorisation. Read `GATE_DECISIONS.md`, `FRONTEND_SPEC.md`, `APP_BLUEPRINT.md`, `BUILD_GUIDE.md`, `SIGNAL_RIBBON_RESEARCH.md` and `ASSET_BRIEF.md`; resolve conflicting assumptions with the user.

## Complete implementation rule

When the user says **build completely**, build every feature, function and integration end to end, including real live integrations, not mocks or partial implementations; configure, run applicable tests, verify and fix issues. Only user-provided `.env` credentials/secrets and final live testing requiring user participation may remain. Never claim completion while implementation remains unfinished; state external blockers and what is needed. Definition of done: everything requested fully built, live-integrated, configured and verified, except those explicitly permitted steps.

## Identity and frontend

Augur is a status-first, opt-in oracle protection console, not a generic marketing template. Sora/Inter/IBM Plex Mono, dark steel and restrained cyan/amber, coded Signal Stage ribbons. Preserve normal cinematic motion and a gentler reduced-motion mode. User supplies logo later: do not fabricate logo, favicon or brand symbol. Functional icons: Google Material Icons Outlined with accessible labels and loading fallback.

Approved section styles: Signal Stage centred hero; wide luminous price chart with time-aligned evidence lane and assessment rail; spotlight plus short recent evidence trail; connected Activity timeline with preview and detailed trace; simulation stage rail/workbench; Integrate field guide + selectable connection path + grouped settings and distinct recovery; full-bleed #13 atmospheric crossing scene followed by footer colophon. Detailed classes, proposed sizes, responsive layout, z-index, semantics and motion are in `FRONTEND_SPEC.md`. Test Augur itself in monochrome against Elide/Veto, not merely a prompt. Avoid their left-copy/right-panel hero repetition.

SVG + CSS/WAAPI are the baseline. When coding is authorised, evaluate and install missing necessary approved dependencies, including chart, animation or 3D tooling if truly needed for a premium result. 3D is not mandatory and cannot distort prices. Provide non-WebGL, reduced-motion and image/font fallback; pause offscreen/hidden work and clean up resources.

## Reference assets

Find actual assets, not imagined substitutes: `reference-10-ribbon-relationship.jpg` (#10 ribbon inspiration; contains third-party text, do not remove markings); `reference-08-signal-strands.jpg` (#8 fine cyan strands); `reference-13-boundary-crossing.jpg` (#13 full-bleed/blended footer still; user confirmed permission). Check `design-references/` only if files actually exist in the user's repository, or inspect exact-named chat attachments. If neither is accessible ask the user; do not assume the prior agent's workspace paths or GitHub publication. Read `SIGNAL_RIBBON_RESEARCH.md` and `ASSET_BRIEF.md` for roles, crop and choreography.

## Functional guardrails

React + Next.js + Tailwind, Solidity/Foundry; pin versions after checking compatibility. Approved routes `/`, `/activity`, `/activity/[event]`, `/simulation`, `/integrate`; public information and proof do not require wallet. Wallet chooser supports verified browser/mobile connection methods; authorisation comes from actual protocol roles. Live subscription with polling fallback and real freshness state. Clearly label simulation, missing and stale data; never invent scores, transactions, thresholds, test results or timings. Pending callback does not equal pause; confirm on destination. Manual authorised resume, explicit per-protocol stale and retry policies; handle idempotency and delayed callbacks.

Price signals first, shared immutable supervised model versions, explicit protocol model opt-in and per-protocol threshold. Actual inference belongs in Reactive workflow; don't replace AI with an off-chain label or rules-only demo. Separate invalid/stale safety policies from AI; report evaluation limitations. Protect user and protocol permissions; existing third-party protocols need explicit compatibility and opt-in.

Read current Omni primary docs rather than legacy snippets. Omni system `0x8888888888888888888888888888888888888888` is documented as of 2026-11-30; recheck network address and ABI before deployment. Destination callbacks require both official proxy authentication and authorised injected reactive sender per current docs; confirm chain proxy, funding and gas. Real feed/event, schedule, acknowledgements, retry mechanics, fallback independence, training data, gas and actual latency remain unverified. Stop and disclose when a selected requirement cannot be implemented; do not silently substitute mock behaviour or change approved decisions.

## Deployment, proof and trust

Once authorised, deliver the complete implementation, genuine testnet deployment and traceable origin→Reactive→callback proof, with separately labelled single-observer monotonic timing where available. Record sources, scopes, uncertainty and failure/unconfirmed runs. Never publish credentials. User requested the three reference files in eventual public repository; local workspace copies do not mean they have been committed. See `BUILD_GUIDE.md` for test, funding and delivery sequence.
