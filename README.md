# Augur

Augur is a status-first, opt-in oracle protection console. It combines an explicitly triggered Chainlink observation adapter, fixed-point feed-forward inference inside a Reactive Omni contract, authenticated destination callbacks, a genuine pausable testnet vault, and a public evidence console.

**Current status:** source implementation and local verification are available. Funded Lasna/Base Sepolia deployment, full-loop transaction hashes and live observer timing are not claimed until the deployment credentials and testnet funds are supplied and the live checks pass.

## Console routes

- `/`: centred Signal Stage, source-labelled price chart, time-aligned evidence lane, assessment rail and recent-event spotlight.
- `/activity`: indexed filters, connected event trail, accessible preview dialog and pagination.
- `/activity/[event]`: shareable origin, Reactive and destination evidence with separate chain timestamps and observer elapsed time.
- `/simulation`: understand, prepare, run and verify workbench for real feed publication or explicitly labelled controlled inputs.
- `/integrate`: public field guide, selectable connection path and role-aware configuration, retry and recovery management.

Public reads work without a wallet. No fabricated prices, scores, transaction hashes, safe states or latency values are used. Missing configuration and unverified integrations remain visible.

## System flow

```text
Operator-called feed adapter on Base Sepolia
  -> Omni subscription and onlySystem react(LogRecord) on Lasna
  -> bounded history, validity and stale/sequencer policy
  -> immutable 8x6x1 fixed-point model inference
  -> protocol threshold and unique episode/request identity
  -> SYSTEM.requestCallbackV_1_0
  -> official Base Sepolia proxy plus authorised Reactive sender
  -> idempotent destination pause and evidence event
  -> indexed reconciliation and optional independent fallback
  -> authorised manual resume, confirmation and safe re-arm
```

The callback receiver inherits the current Omni `AbstractCallback`. It checks both the official proxy and the injected Reactive sender. Retries are operator-led and bounded; timeout alone is not treated as destination failure. The optional fallback requires a separate authorised trigger and per-protocol opt-in, so it cannot override a continue-and-alert policy by default.

## Local setup

Requirements: Node.js 26, npm 11, Python 3.13, GitHub CLI and Git.

```bash
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r model/requirements.txt
bash scripts/install-tooling.sh
cp .env.example .env
```

Fill `.env` using the comments in `.env.example`. Never commit it. Public RPC and documented network values are prefilled. Contract addresses, provider credentials and undecided live policy values remain blank.

## Verification

```bash
npm run lint
npm test
npm run test:model
npm run test:contracts
npm run build
npm run test:e2e
```

Or run the combined check:

```bash
npm run check
```

Contract tests cover forged callers, proxy/sender authentication, role failures, invalid and stale inputs, feed upgrades, ordering and duplicates, bounded retries, expiry and replay, pause/resume/re-arm, independent fallback, deposits/withdrawals, gas and model parity/fuzzing. Browser tests cover every route, direct traces, preview focus return, mobile navigation, reduced motion, 44px navigation targets and narrow viewport overflow.

## Model

`model/train.py` downloads CC0 hourly ETHUSDT data, records hashes, creates chronological normal splits and separate controlled scenarios, trains the 8x6x1 network, measures false alarms and misses, evaluates a simple baseline, and exports:

- `model/artifacts/model-v1.json`
- `model/artifacts/evaluation.json`
- `model/artifacts/training-provenance.json`
- `contracts/src/AugurModelV1.sol`
- eight on-chain/off-chain parity vectors

The baseline currently outperforms the neural network on the held-out controlled split. No real-incident metric or live prevention claim is made. See `DATA_PROVENANCE.md` and `THIRD_PARTY_NOTICES.md`.

## Indexer and observer

The repository supports a local atomic JSON store or Upstash Redis REST persistence. The observer polls confirmed logs, reconciles missed ranges, removes reorged evidence, correlates request IDs, and preserves source provenance. Optional WebSocket subscriptions trigger the same reconciliation path with polling still active.

```bash
npm run reconcile
npm run observer
```

Start `npm run observer` before the origin transaction when full-loop monotonic timing is required. Cron reconciliation deliberately leaves observer elapsed time unavailable. Vercel cron is configured for `/api/cron/reconcile`, but persistent Redis and `CRON_SECRET` are required. Hobby deployments use one daily cron run; use the long-running observer for near-real-time indexing.

## Live deployment

See `DEPLOYMENT.md` for the ordered Foundry scripts, funding, role, verification and evidence requirements. Do not deploy with blank policy values or an unverified sequencer configuration. `ALLOW_MISSING_SEQUENCER=true` is a disclosed testnet-only fallback, not a production safety guarantee.

## Submission status

The Reactive Omni Buildathon page lists a 2026-12-05 20:00 UTC deadline. A submission requires the public repository, deployed addresses, full-loop hashes and a demo video under three minutes. Repository source is available; deployed addresses, funded traces and video remain external delivery items until live execution is complete.
