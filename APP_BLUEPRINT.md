# Augur — Application blueprint

> **PROPOSED FINAL SPECIFICATION — USER REVIEW REQUIRED.** Approved gate decisions are recorded in `GATE_DECISIONS.md`. This is a planned system, not a completed build or live security/performance guarantee. No application coding or deployment until the user approves all final specifications.

## Product, users and scope

An opt-in protective layer for compatible lending/vault protocols. Monitor verified oracle-related price signals, run a small supervised model inside the Reactive workflow, and request a narrowly authorised protective action when the selected protocol's criteria are met. A protocol can act only if it deliberately integrates and grants the relevant authority. Audience: protocol teams and buildathon judges. Public route `/` → `/activity` → `/activity/[event]`; `/simulation`; `/integrate` including role-scoped management. Public information needs no wallet. Native apps and production deployment are not assumed.

## Approved composition and UX contract

- **Signal Stage** scene-setting status-first hero; wide luminous price chart plus aligned evidence lane and adjacent assessment rail; recent-event spotlight plus short vertical trail. Chart is accurate, source-labelled, responsive and accessible via text/table.
- **Activity** uses a connected timeline with backed-by-real-data filters; event preview then shareable detail route with stage overview and chronological evidence. Unobserved, pending, unavailable and failure never look confirmed.
- **Simulation** uses understand/prepare/run/verify, desktop stage rail and active work area; mobile vertical reflow; real testnet demo and separate controlled scenario; verify actual transaction outcomes.
- **Integrate** combines public field guide and selectable connection path with conventional text, and grouped role-aware management. Footer uses full-bleed #13 crossing blended into the dark field, scene followed by colophon. Full visual classes and asset rules in `FRONTEND_SPEC.md`.
- Persistent labelled status and contextual notices: loading, monitoring, warning, request pending, confirmed pause, failed/unconfirmed, stale/unavailable. The live market chart does not freeze just because a circuit pauses. Public evidence and freshness remain visible independently of wallet state.

## System flow and trust boundaries

```text
Verified feed event OR explicitly triggered normalising adapter event
 → Omni system subscription → authenticated react(log) on Lasna
 → validate source, price, time, ordering, availability and warm-up
 → shared versioned fixed-point supervised inference
 → protocol-specific threshold and configured stale/failure policy
 → identify incident/request → request destination callback
 → authenticated destination proxy + authorised reactive sender
 → opt-in vault/adapter performs permitted pause, emits result
 → public index/observer reconciles verifiable origin/reactive/destination evidence
 → operator reviews and submits manual resume after confirmed pause
```

No cross-chain synchronous contract read is assumed. An adapter does not autonomously fire: disclose who calls it, timing, funding, validation and trust. Separate actual feed observations from controlled test inputs. Feed proxy reads, aggregator-emitted events and upgrades are different concerns. Verify actual event ABI, network, asset, decimals, timestamp, round, cadence and L2 sequencer status before selection. Required source unavailability follows each protocol's explicit continue-and-alert or request-pause choice; detecting absence requires a verified schedule or another disclosed trigger.

## Research-backed network facts (checked 2026-11-30; recheck before deployment)

- Official [Omni docs](https://dev.reactive.network/) describe `react(... )` guarded by `onlySystem` and callbacks through `requestCallbackV_1_0`, not legacy RVM emitted callbacks. [Network parameters](https://dev.reactive.network/reactive-mainnet) identify Lasna chain 5318007 and Omni system `0x8888888888888888888888888888888888888888`; old `0x0000000000000000000000000000000000fffFfF` examples are legacy and must not be silently substituted.
- [Supported chain table](https://dev.reactive.network/origins-and-destinations) lists Base Sepolia 84532, proxy `0x476F44b11F5C942c58f4c8E3d0300E5710743585`; Unichain Sepolia 1301, proxy `0x775c9B990ADe401060B78D0e98684eEf8d2466C1`. Both are listed for origin/destination. Recheck addresses and actual contract code/funding before use; listing does not prove a particular feed emits usable events.
- Current [callback documentation](https://dev.reactive.network/callback-contracts) says check both authorised proxy caller and injected authorised reactive-contract address; the proxy overwrites the first address payload argument. Implement against tested Omni interfaces, not a home-grown single check. Reactive and destination callbacks need funding; debts can stop execution. Check [economy](https://dev.reactive.network/economy) for current gas caps, reserves, charges and debt.
- [Chainlink feed API](https://docs.chain.link/data-feeds/api-reference) describes proxy reads and timestamp fields; [L2 guidance](https://docs.chain.link/data-feeds/getting-started) calls for sequencer checks. No real feed source, event cadence, demo transaction, observer timing or model performance has yet been verified for Augur.
- [Every Second Counts](https://dorahacks.io/hackathon/reactive-omni-buildathon/tracks) requires Lasna/mainnet with Base Sepolia and/or Unichain Sepolia, working demo and measured full-loop latency. [Submission](https://dorahacks.io/hackathon/reactive-omni-buildathon/detail) asks for public open-source repo, deployment addresses, full-loop transaction hashes and video under three minutes. Recheck deadline/rules; no repo exists yet.

## Contract/module responsibilities

| Module | Source of truth and responsibility | Important failure |
|---|---|---|
| Feed source / adapter | Validated real logs or adapter emitted observation with provenance; simulation explicitly distinct | missing/untrusted event, upgrade, invalid time, stale or sequencer down |
| Reactive monitor | System-authenticated logs, bounded history, inference and policy, unique request identity | out-of-order/duplicate, stale, underfunding, gas limit |
| Immutable model version | feature schema, weights, scale, training/evaluation provenance; shared across integrations | invalid feature/schema, overflow or excessive gas |
| Protocol config/roles | selected shared version, threshold, stale policy, retry choice; separate configuration and recovery roles, optionally same holder | unauthorised changes, wrong chain, no explicit policy |
| Callback receiver + protocol adapter | validate actual proxy and authorised reactive sender, request ID, chain/scope/expiry, execute idempotent authorised pause | replay, delayed duplicate, forged sender, revert/debt |
| Testnet vault | genuine deployed compatible pause/resume control and independently triggered optional fallback | unconfirmed or failed action; fallback itself depends on a verified trigger |
| Index/observer | correlate IDs and chain evidence; persist provenance and reorg-aware records; monotonic observer timing only while running | partial records, provider outage, unavailable timing |
| Next.js frontend | readable app, state from authenticated data sources, wallet-triggered tx and evidence display | stale cache, subscription interruption, rejection/network mismatch |

Precise names/ABIs, storage choices, RPC and index deployment are design work to validate. Pin dependencies and compiler after compatibility checks. Install required approved packages only once build is authorised.

## Model and lifecycle

Price features first: include only validated inputs; use additional market context only for a later model version. Supervised feed-forward network, fixed-point inference inside actual `react()`; determine features, weights, scaling, range and architecture from verified data/evaluation/gas. Historic prices are not automatically safe. Train on documented historical data and labelled controlled scenarios, add real documented incidents where data and labels are substantiated. Split held-out evaluation by time/scenario/incident; report simulated and real incident performance separately, false positives and misses, and compare an explicit non-AI baseline when practical. Match off-chain feature construction and on-chain quantisation/rounding; test boundary/overflow parity. No thresholds, scores, performance or claims until measured.

Immutable shared versions are published through a restricted publisher; each protocol's configuration administrator opts in, reviewing threshold. Roles are separate from the recovery operator and role administrator, although the protocol may deliberately assign multiple roles to one account. Confirm how protocol settings cross chain; record effective version/config as evidence, not assumed synchronous propagation.

**States and transitions:** monitor valid/warmed inputs → warn/threshold met → unique request pending → destination confirmation OR failure/unconfirmed. Per-protocol bounded automatic retry or operator-led retry must be safe under late original delivery, and needs a verified trigger/outcome mechanism; timeout alone is not proof of failure. Confirmed pause → authorised manual resume submission → destination confirmation → close episode and re-arm; next validated event can initiate a new request. Sequence/expiry must reject old callbacks. Stale-data policy remains explicit; protocol-side optional fallback is separate from AI and callback path where actually implemented, requires its own trigger and is not guaranteed.

## Data and user interaction contracts

| Field | Source | UI if unavailable |
|---|---|---|
| Observed price, unit, source and event time | verified actual feed/adapter event or explicitly labelled simulation | gap, unavailable or stale, never fabricated |
| Model score/version and configuration | actual model execution + protocol config with effective version | warm-up/unavailable, not zero |
| Request and transaction stages | real chain records correlated by request ID | pending/unconfirmed; no success claim |
| Pause/resume state | confirmed destination contract state/receipt | pending or unknown; do not assume pause or resume |
| Latency | observer monotonic clock start and end for same run plus on-chain tx evidence | measurement unavailable; never reconstruct as live elapsed |
| Permissions | connected account + actual relevant on-chain role | explain wallet/network/role, keep public reads available |

Use verified live subscriptions with periodic refresh fallback, reconnect and missed-log reconciliation; indicate last verified update, manage duplicates and reorgs as relevant. Loading/empty/failed/unavailable/rejected states persist until resolved, never only transient toast. Do not publish secrets into browser-facing configuration.

## Measurement and proof

Start one observer before the origin event, measure monotonic time from observation of origin log to observation of the confirmed destination outcome. Document host, provider, method, confirmation criterion, connection delays, correlation, reorg handling and failure/unconfirmed runs; separate each observed stage if available. Separately provide origin, Reactive and destination transaction hashes and block timestamps. Cross-chain timestamps are not perfectly synchronised and do not justify sub-second claims; observer time includes event delivery delay. No observer = no observer timing.

## Security, verification and done

Test authorised callback origin/proxy, role changes, arbitrary fabricated log, precision and overflow, duplicate/replay/late delivery, feed upgrades, stale/no events, retries/exhaustion, recovery/rearm, expiry, debt/funding, sequencer and chain outages, valid wallet states and accessibility. Tests must include unit, property/fuzz, integration and genuine funded testnet proof. Document source, costs, funding, limitations and non-guarantees.

**COMPLETE IMPLEMENTATION RULE:** 'Build completely' means implement every requested feature and live integration end to end, run tests, verify and fix issues. Only user-supplied `.env` credentials/secrets and final live testing requiring user participation may remain. Never claim completion with unfinished work; explain external blockers and what is needed. Definition of done: fully built, live-integrated, configured and verified except permitted steps. This rule activates only after final specifications are approved.
