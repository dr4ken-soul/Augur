#!/usr/bin/env python3
"""Optional local Qwen2.5-VL visual QA over existing Playwright region crops."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
REGIONS = ROOT / "test-results" / "visual-review"
OUTPUT = ROOT / "test-results" / "vision-reviews"
MODEL = ROOT / ".tooling/vision/models/Qwen2.5-VL-7B-Instruct-Q4_K_M.gguf"
PROJECTOR = ROOT / ".tooling/vision/models/mmproj-Qwen2.5-VL-7B-Instruct-Q8_0.gguf"
CLI = ROOT / ".tooling/vision/bin/llama-b12897/llama-mtmd-cli"
PROMPT = (
    "You are a senior frontend visual QA reviewer. Inspect this Augur screenshot region. "
    "Identify only concrete visible issues in layout, typography, contrast, chart/evidence presentation, "
    "spacing, artwork crop and mobile readability where applicable. Do not invent functionality. "
    "If a category is good, say so briefly. Be specific and concise."
)


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:]:
        source = REGIONS / f"{name}.png"
        small = REGIONS / f"{name}-small.png"
        image = Image.open(source).convert("RGB")
        image.thumbnail((640, 640), Image.Resampling.LANCZOS)
        image.save(small)
        result = subprocess.run(
            [
                str(CLI), "-m", str(MODEL), "--mmproj", str(PROJECTOR), "--image", str(small),
                "-p", PROMPT, "-n", "160", "--temp", "0.1", "-t", "16", "--no-warmup",
                "--ctx-size", "4096", "-ngl", "0", "--no-mmproj-offload", "--image-max-tokens", "512",
            ],
            cwd=ROOT,
            capture_output=True,
            text=True,
            timeout=300,
        )
        (OUTPUT / f"{name}.txt").write_text(result.stdout + result.stderr)
        print(f"{name}: exit {result.returncode}", flush=True)
        if result.returncode:
            raise SystemExit(result.returncode)


if __name__ == "__main__":
    main()
