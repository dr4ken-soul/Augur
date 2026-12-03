#!/usr/bin/env python3
"""Reproducible funded deployment and full-loop proof for GitHub Actions or a suitable runner."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTRACTS = ROOT / "contracts"
DEPLOYMENTS = ROOT / "deployments"


def read_env():
    runner_values = dict(os.environ)
    values = {}
    for raw in (ROOT / ".env").read_text().splitlines():
        line = raw.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            values[key] = value
    values.update(runner_values)
    deployment_files = {
        "base-sepolia.json": {"originAdapter": "ORIGIN_ADAPTER_ADDRESS", "vault": "VAULT_ADDRESS"},
        "lasna.json": {"reactiveMonitor": "REACTIVE_MONITOR_ADDRESS", "model": "MODEL_ADDRESS"},
        "base-sepolia-callback.json": {"callbackAdapter": "CALLBACK_ADAPTER_ADDRESS"},
    }
    for filename, mapping in deployment_files.items():
        path = DEPLOYMENTS / filename
        if not path.exists():
            continue
        data = json.loads(path.read_text())
        for source, target in mapping.items():
            if data.get(source):
                values[target] = data[source]
                values[f"NEXT_PUBLIC_{target}"] = data[source]
    return values


def set_env(**updates):
    path = ROOT / ".env"
    lines = path.read_text().splitlines()
    for key, value in updates.items():
        prefix = f"{key}="
        found = False
        for index, line in enumerate(lines):
            if line.startswith(prefix):
                lines[index] = f"{key}={value}"
                found = True
        if not found:
            lines.append(f"{key}={value}")
    path.write_text("\n".join(lines) + "\n")


def rpc(url, method, params=None):
    payload = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params or []}).encode()
    request = urllib.request.Request(
        url,
        data=payload,
        headers={
            "content-type": "application/json",
            "user-agent": "augur-live-integration/1.0",
        },
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        result = json.load(response)
    if "error" in result:
        raise RuntimeError(result["error"])
    return result["result"]


def run(command, env=None, log_name=None, cwd=ROOT):
    environment = os.environ.copy()
    environment.update(read_env())
    if env:
        environment.update(env)
    output = subprocess.run(command, cwd=cwd, env=environment, capture_output=True, text=True)
    if log_name:
        log_dir = DEPLOYMENTS / "logs"
        log_dir.mkdir(parents=True, exist_ok=True)
        (log_dir / f"{log_name}.log").write_text(output.stdout + output.stderr)
    if output.returncode:
        print(output.stdout)
        print(output.stderr)
        raise RuntimeError(f"command failed: {' '.join(command)}")
    return output.stdout


def forge(script, rpc_url, log_name):
    contract = script.removesuffix(".s.sol")
    return run([
        str(ROOT / ".tooling/foundry/forge"), "script", f"script/{script}:{contract}",
        "--rpc-url", rpc_url, "--broadcast", "-vv",
    ], log_name=log_name, cwd=CONTRACTS)


def update_from_deployment(path):
    data = json.loads(path.read_text())
    for key, value in data.items():
        if not isinstance(value, str) or not value.startswith("0x"):
            continue
        mapping = {
            "originAdapter": "ORIGIN_ADAPTER_ADDRESS",
            "reactiveMonitor": "REACTIVE_MONITOR_ADDRESS",
            "callbackAdapter": "CALLBACK_ADAPTER_ADDRESS",
            "vault": "VAULT_ADDRESS",
            "model": "MODEL_ADDRESS",
        }
        if key in mapping:
            set_env(**{mapping[key]: value, f"NEXT_PUBLIC_{mapping[key]}": value})
    return data


def wait_for_status(expected, timeout_seconds):
    deadline = time.time() + timeout_seconds
    path = ROOT / ".augur-data/events.json"
    while time.time() < deadline:
        if path.exists():
            state = json.loads(path.read_text())
            for event in state.get("events", []):
                if event.get("status") == expected:
                    return event
        time.sleep(10)
    raise TimeoutError(f"no {expected} evidence within {timeout_seconds} seconds")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--phase", choices=["deploy", "proof"], default="deploy")
    args = parser.parse_args()
    env = read_env()
    if not env.get("DEPLOYER_PRIVATE_KEY"):
        raise RuntimeError("DEPLOYER_PRIVATE_KEY is required in .env or the runner secret")
    for key in ["STALE_POLICY", "MAX_STALE_SECONDS", "MAX_RETRIES", "CALLBACK_TTL_SECONDS", "FUNDING_WEI"]:
        if not env.get(key):
            raise RuntimeError(f"{key} is required")
    DEPLOYMENTS.mkdir(exist_ok=True)
    start_block = int(rpc(env["DESTINATION_RPC_URL"], "eth_blockNumber"), 16)
    set_env(INDEX_START_BLOCK=str(start_block), OBSERVER_POLL_MS="5000")
    base = env["DESTINATION_RPC_URL"]
    lasna = env["REACTIVE_RPC_URL"]

    configured = all(env.get(key) for key in [
        "ORIGIN_ADAPTER_ADDRESS", "REACTIVE_MONITOR_ADDRESS", "CALLBACK_ADAPTER_ADDRESS", "VAULT_ADDRESS", "MODEL_ADDRESS",
    ])
    if configured:
        destination = {
            "originAdapter": env["ORIGIN_ADAPTER_ADDRESS"],
            "vault": env["VAULT_ADDRESS"],
        }
        reactive = {
            "reactiveMonitor": env["REACTIVE_MONITOR_ADDRESS"],
            "model": env["MODEL_ADDRESS"],
        }
        callback = {"callbackAdapter": env["CALLBACK_ADAPTER_ADDRESS"]}
    else:
        forge("DeployDestination.s.sol", base, "01-destination")
        destination = update_from_deployment(DEPLOYMENTS / "base-sepolia.json")
        forge("RequestReactiveFaucet.s.sol", base, "02-reactive-faucet")
        forge("DeployReactive.s.sol", lasna, "03-reactive")
        reactive = update_from_deployment(DEPLOYMENTS / "lasna.json")
        forge("DeployCallback.s.sol", base, "04-callback")
        callback = update_from_deployment(DEPLOYMENTS / "base-sepolia-callback.json")
    if not configured:
        forge("ConfigureReactive.s.sol", lasna, "05-configure")
        forge("FundOperations.s.sol", base, "06-fund-callback")
        forge("FundOperations.s.sol", lasna, "07-fund-reactive")
    verification = run(["npm", "run", "verify:deployment"], log_name="08-verification")
    if args.phase == "deploy":
        print(json.dumps({"status": "deployed", "destination": destination, "reactive": reactive, "callback": callback}, indent=2))
        return

    observer = subprocess.Popen(
        ["npm", "run", "observer"],
        cwd=ROOT,
        env={**os.environ, **read_env()},
        stdout=(DEPLOYMENTS / "observer.log").open("w"),
        stderr=subprocess.STDOUT,
    )
    report = {"status": "unconfirmed", "startedAt": datetime.now(timezone.utc).isoformat()}
    try:
        time.sleep(10)
        forge("PublishObservation.s.sol", base, "08-origin-observation")
        paused = wait_for_status("pause_confirmed", 15 * 60)
        report["pause"] = paused
        forge("ResumeProtocol.s.sol", base, "09-manual-resume")
        resumed = wait_for_status("monitoring", 5 * 60)
        report["resume"] = resumed
        report["status"] = "verified"
    except Exception as error:
        report["error"] = str(error)
    finally:
        observer.terminate()
        try:
            observer.wait(timeout=15)
        except subprocess.TimeoutExpired:
            observer.kill()
            observer.wait()
        report["finishedAt"] = datetime.now(timezone.utc).isoformat()
        report["destination"] = destination
        report["reactive"] = reactive
        report["callback"] = callback
        report["verification"] = verification
        (DEPLOYMENTS / "live-proof.json").write_text(json.dumps(report, indent=2) + "\n")
    if report["status"] != "verified":
        raise RuntimeError(report.get("error", "live proof failed"))
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
