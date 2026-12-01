# Live deployment and recovery guide

This guide is for Base Sepolia and Reactive Lasna. Do not treat a local build or test as live proof.

## 1. Preflight

1. Recheck https://dev.reactive.network/reactive-mainnet, https://dev.reactive.network/origins-and-destinations, https://dev.reactive.network/economy and the Chainlink feed documentation.
2. Use a dedicated testnet deployer. Supply `DEPLOYER_PRIVATE_KEY` only through the ignored `.env`. Never paste it into chat or commit it.
3. Fund the deployer with Base Sepolia ETH. Fund the Reactive contract and callback recipient for their own execution fees. Any debt stops delivery.
4. Fill `STALE_POLICY`, `MAX_STALE_SECONDS`, `MAX_RETRIES` and `CALLBACK_TTL_SECONDS` deliberately. Set `PROTOCOL_ID`, role accounts and callback funding before broadcast.
5. Verify the selected sequencer feed. No official Base Sepolia sequencer feed was verified during the build. `ALLOW_MISSING_SEQUENCER=true` is an explicit testnet risk acceptance and is displayed as missing evidence, not as a sequencer check.

Load the environment without printing secrets:

```bash
set -a
source .env
set +a
bash scripts/install-tooling.sh
```

## 2. Deploy origin adapter and vault on Base Sepolia

```bash
cd contracts
../.tooling/foundry/forge script script/DeployDestination.s.sol \
  --rpc-url "$DESTINATION_RPC_URL" --broadcast -vvvv
cd ..
```

The script writes `deployments/base-sepolia.json`. Copy `originAdapter` and `vault` into both server and `NEXT_PUBLIC_` address variables in `.env`.

## 3. Deploy immutable model and Reactive monitor on Lasna

```bash
cd contracts
../.tooling/foundry/forge script script/DeployReactive.s.sol \
  --rpc-url "$REACTIVE_RPC_URL" --broadcast -vvvv
cd ..
```

Copy `model` and `reactiveMonitor` into `.env`. The monitor subscribes to the origin adapter and destination vault evidence events. Its system provider must be `0x8888888888888888888888888888888888888888`.

## 4. Deploy callback receiver on Base Sepolia

```bash
cd contracts
../.tooling/foundry/forge script script/DeployCallback.s.sol \
  --rpc-url "$DESTINATION_RPC_URL" --broadcast -vvvv
cd ..
```

The default proxy is the documented Base Sepolia proxy `0x476F44b11F5C942c58f4c8E3d0300E5710743585`. Recheck it before broadcast. The callback sender is immutable, so a wrong Reactive address requires redeployment. The script grants the callback adapter the vault's adapter role.

## 5. Configure protocol opt-in on Lasna

```bash
cd contracts
../.tooling/foundry/forge script script/ConfigureReactive.s.sol \
  --rpc-url "$REACTIVE_RPC_URL" --broadcast -vvvv
cd ..
```

The script reads the recommended threshold from the deployed immutable model and applies the explicitly supplied stale, retry and expiry policies. Review role centralisation before granting access to production accounts. Configuration admin, recovery operator and independent fallback trigger are separate roles even if one account initially holds several.

## 6. Verify code, addresses, roles and funding

```bash
npm run verify:deployment
```

The verifier checks chain IDs, deployed code, current feed round and aggregator, model version, callback sender and system/proxy providers. Also inspect each account's balance, reserves and debt through the official system contract and callback proxy. A successful CLI deployment is not enough.

Fund through the official `depositTo(address)` routes where applicable. Direct transfers do not create reserves or automatically clear debt. Both contracts expose `coverDebt()` for their own balance.

## 7. Observe the actual full loop

1. Start `npm run observer` before the origin transaction and configure full history from the deployment block.
2. Publish a verified origin observation with the operator wallet or run an explicitly labelled controlled simulation.
3. Record the origin transaction, Reactive assessment/request, destination result and model/protocol configuration.
4. Confirm the destination pause before displaying it. Do not equate a callback request with a pause.
5. Submit authorised manual resume, confirm it, then verify that old callbacks are rejected and a new episode can arm.
6. Record failed, rejected, unconfirmed and retry runs as well as successes. Document RPC host, provider delays, confirmation criteria and reorg handling.

Use `npm run verify:deployment` and the public Activity trace as complementary checks. A green local integration test does not replace this funded testnet proof.

## 8. Recovery and operations

- Keep Reactive and callback balances, reserves and debt under alert. Delivery can stop without a frontend error.
- Keep proxy/aggregator mapping under review. Feed upgrades are emitted and indexed, not silently pinned.
- Retry only through the authorised operator-led path and the configured bound. Late originals are idempotent at the destination.
- Resume only after a confirmed destination pause and with the recovery role. Resume emits confirmation and closes the episode before re-arm.
- The independent fallback trigger works only after explicit protocol opt-in. It has its own role and dependencies and does not override continue-and-alert by default.
- Verify contract source through the current Sourcify process after deployment. Save deployment artifacts without secrets.

## External blockers at source handoff

A deployer key, testnet funds, live policy choices, deployed addresses and funded observer execution are required. The sandbox could not reach public Base Sepolia RPC endpoints during preflight, so current live logs and gas were not claimed. The deployed app must recheck those paths before any live transaction.
