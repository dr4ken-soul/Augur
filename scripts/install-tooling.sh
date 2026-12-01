#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p .tooling/foundry .tooling/downloads
if [ ! -x .tooling/foundry/forge ]; then
  gh release download v1.10.1 -R foundry-rs/foundry -p '*linux_amd64.tar.gz' --clobber -D .tooling/downloads
  tar -xzf .tooling/downloads/foundry_v1.10.1_linux_amd64.tar.gz -C .tooling/foundry
fi
if [ ! -x .tooling/solc ]; then
  gh release download v0.8.29 -R ethereum/solidity -p 'solc-static-linux' --clobber -D .tooling/downloads
  cp .tooling/downloads/solc-static-linux .tooling/solc
  chmod +x .tooling/solc
fi
git submodule update --init --recursive
.tooling/foundry/forge --version
.tooling/solc --version
