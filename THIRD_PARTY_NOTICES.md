# Third-party notices and pinned supply chain

## Application and build dependencies

- Next.js 16.4.6, React 19.3.1, Tailwind CSS 4.3.5, wagmi 2.19.5, viem 2.58.8, RainbowKit 2.2.10 and all transitive npm dependencies are locked in `package-lock.json`. Their package-provided licence texts remain in `node_modules` during installation. Run `npm ci` and `npm audit` when reviewing a release.
- Python 3.13 is used with NumPy 2.4.3 and pyarrow 23.0.0, pinned in `model/requirements.txt`. Raw training data and virtual environments are not committed.
- Foundry 1.10.1 and solc 0.8.29 are installed into the ignored `.tooling/` directory by `scripts/install-tooling.sh`. Compiler and test outputs are ignored.

## Vendored or linked Solidity dependencies

- `Reactive-Network/reactive-lib-omni`, commit `3ade0dcf1d27e67e5783ef807e73a1b9e0c0cce8`, is linked as a Git submodule at `contracts/lib/reactive-lib-omni`. Upstream source files declare `UNLICENSED`; no upstream licence file was present at review. No copy of that source is hosted directly in this repository. Review upstream terms before production distribution.
- `OpenZeppelin/openzeppelin-contracts` v5.7.0 is vendored under `contracts/lib/openzeppelin-contracts` with its MIT licence.
- `foundry-rs/forge-std`, commit `15b2df92a05d4d2f76a06653872fefb287e0e01c`, is vendored under `contracts/lib/forge-std` with its MIT and Apache licence files.

## Data and visual assets

- Hourly ETHUSDT training candles come from `Speirsy11/crypto-dataset`, commit `42175e642e1e3c448a065bdcbae2127f90a75ea3`. The publisher dedicates the dataset to CC0 1.0 and identifies Binance public market data as the upstream source. The CC0 dedication belongs to the dataset publisher; no upstream Binance licence is implied.
- `reference-08-signal-strands.jpg`, `reference-10-ribbon-relationship.jpg` and `reference-13-boundary-crossing.jpg` are user-supplied assets. Reference #10 contains third-party text and is not altered. Reference #13 usage was confirmed by the user. Hero ribbons are original SVG paths, not traced artwork.
- Sora, Inter, IBM Plex Mono and Material Symbols Outlined are requested from Google Fonts with browser fallbacks. Their provider licences and availability should be reviewed before self-hosting a release.
