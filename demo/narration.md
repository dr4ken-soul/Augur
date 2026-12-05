# Augur demo film, narration script

Every line is a caption cue. Each line is synthesised separately, so the caption timing is
measured, never guessed. Only verified claims. No em dashes.

| cue | beat | line |
|---|---|---|
| 01 | 1 | A price feed is a claim about the world. |
| 02 | 1 | It is not signed by anyone. |
| 03 | 1 | Your vault cannot tell a fresh price from a frozen one. |
| 04 | 2 | Augur builds a chain of custody instead. |
| 05 | 2 | An operator publishes a verified observation from the Chainlink proxy. |
| 06 | 2 | The Reactive contract runs the model and applies your stale policy. |
| 07 | 2 | Then it asks the destination vault to pause. |
| 08 | 3 | Every part of that path is on chain. |
| 09 | 3 | The origin adapter and the vault on Base Sepolia. |
| 10 | 3 | The monitor and the immutable model on Lasna. |
| 11 | 3 | The callback receiver back on Base Sepolia, behind the official proxy. |
| 12 | 3 | Each contract's code is read from chain before anything is funded. |
| 13 | 4 | Here is one request, carried across two chains. |
| 14 | 4 | The origin observation. The Reactive request. The callback. |
| 15 | 4 | The destination pause, confirmed. |
| 16 | 4 | The transaction hash, the block number, the timestamp. |
| 17 | 4 | Every value on screen was read from the chain, not written for the film. |
| 18 | 5 | The pause is idempotent. Replays do not double execute. |
| 19 | 5 | An authorised operator resumes. The episode closes. |
| 20 | 5 | Late callbacks are rejected, and a new episode arms cleanly. |
| 21 | 6 | Every observation, stage and transaction is indexed with its source. |
| 22 | 6 | The evidence store is persistent, so the trail outlives the server that produced it. |
| 23 | 7 | Now, what Augur does not do. |
| 24 | 7 | It does not claim a prevented incident. |
| 25 | 7 | It does not fake a sequencer feed. Base Sepolia has no published uptime feed, so that status stays visibly unknown. |
| 26 | 7 | On held out controlled tests a simple baseline still beats the neural network, and we publish that. |
| 27 | 7 | Augur is opt in. It never moves funds on its own. |
| 28 | 7 | It pauses, and a human decides to resume. |
