# Data, training and measurement provenance

## Verified sources

- **Model input:** `Speirsy11/crypto-dataset`, commit `42175e642e1e3c448a065bdcbae2127f90a75ea3`, hourly ETHUSDT candles from complete UTC months 2020-01 through 2025-12. The publisher supplies a CC0 1.0 dedication and identifies Binance public 1-minute market data as the upstream source. Raw parquet files and their hashes are excluded from Git.
- **Network interfaces:** Reactive Omni `react(LogRecord)` and `requestCallbackV_1_0` were checked against https://dev.reactive.network/reactive-contracts and https://dev.reactive.network/callback-contracts. Lasna chain 5318007 and the Omni system contract are documented at https://dev.reactive.network/reactive-mainnet. Base Sepolia callback proxy `0x476F44b11F5C942c58f4c8E3d0300E5710743585` is listed at https://dev.reactive.network/origins-and-destinations.
- **Feed:** Base Sepolia ETH/USD proxy `0x4aDC67696bA383F43DD60A9e78F2C97Fbbfc7cb1` is identified in Chainlink documentation and its verified contract ABI. Proxy reads and aggregator-emitted events are treated as different evidence. The adapter records the current aggregator on every operator-triggered publication.
- **Buildathon:** https://dorahacks.io/hackathon/reactive-omni-buildathon/detail lists a 2026-12-05 20:00 UTC deadline, public open-source repository, deployed addresses, full-loop hashes and a demo video under three minutes. Live traces and video remain outstanding until funded testnet execution.

## Feature and split contract

Eight price-only features are computed after 24 prior observations: 1/4/12-observation percentage returns, 12-observation volatility, deviation from the 12-observation mean, close-derived range, 24-observation drawdown and update gap in days. Features are clipped to +/-20 and quantised at scale 1,000,000. Candle high/low fields are deliberately excluded because Chainlink observations do not provide them.

Normal windows are split chronologically 60/20/20. Training scenarios are sudden spike, flash crash and slow drift. Validation uses stale-jump. Held-out tests use whipsaw and noisy-depeg. Controlled simulations are never reported as real incidents. A simple absolute-one-step-return baseline is evaluated on the same splits.

## Measured results

The generated values in `model/artifacts/evaluation.json` are the only model metrics used by the application. They are recomputed by `npm run train:model`; they are not live effectiveness claims. The current simple baseline outperforms the neural network on the held-out controlled split. Real-incident evaluation is unavailable because no substantiated labelled incident dataset was used.

Eight parity vectors in `contracts/test/ModelParity.t.sol` compare Python integer inference with the generated Solidity model. A separate fuzz test exercises bounded signed inputs. The final Reactive inference call is tested below the documented 900,000-gas cap. This is local evidence, not a funded Lasna gas measurement.

## Observer timing

The long-running observer records `performance.now()` only when it observes an origin log and later observes the matching destination result in the same process and session. Chain timestamps and transaction hashes are stored separately. Serverless cron records do not invent monotonic elapsed time. Missing observers, missing stages and reorg removals produce unavailable timing or unconfirmed states.
