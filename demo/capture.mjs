// Augur demo capture. Runs in the GitHub Actions runner.
// Captures the real Augur product over real chain data.
//
// Two sources, both real:
//   1. the live deployment at APP_URL (real hosted product, real live data)
//   2. a local production build with the deployed contract addresses and live
//      RPCs, so the Activity trail shows real indexed chain events instead of
//      an empty state
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const OUT = process.env.CAPTURE_DIR || "captures";
const APP_URL = process.env.APP_URL || "http://127.0.0.1:3000";
const WIDTH = 1920;
const HEIGHT = 1080;

fs.mkdirSync(OUT, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function shoot(page, name, { path: route = "/", full = false, settle = 2500 } = {}) {
  await page.goto(`${APP_URL}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await wait(settle);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file, fullPage: full });
  console.log(`captured ${name} <- ${route}`);
  return file;
}

const browser = await chromium.launch({ args: ["--no-sandbox", "--force-color-profile=srgb"] });
const context = await browser.newContext({
  viewport: { width: WIDTH, height: HEIGHT },
  deviceScaleFactor: 1,
  colorScheme: "dark",
  reducedMotion: "no-preference",
});
const page = await context.newPage();
page.on("console", (m) => {
  if (m.type() === "error") console.log(`console-error: ${m.text()}`);
});

await shoot(page, "overview", { path: "/", settle: 4000 });
await shoot(page, "overview-full", { path: "/", full: true, settle: 4000 });
await shoot(page, "activity", { path: "/activity", settle: 3500 });
await shoot(page, "simulation", { path: "/simulation", settle: 3000 });
await shoot(page, "integrate", { path: "/integrate", settle: 3000 });

// Real indexed events, taken from the local evidence store written by the
// reconcile step, so the Activity capture is not an empty state.
const statePath = process.env.EVIDENCE_STATE || ".augur-data/events.json";
if (fs.existsSync(statePath)) {
  const state = JSON.parse(fs.readFileSync(statePath, "utf8"));
  const events = state.events || [];
  console.log(`indexed events: ${events.length}`);
  if (events.length) {
    const withTrace = events.find((e) => e.stages?.destination?.txHash) || events[0];
    await shoot(page, "activity-trace", { path: `/activity/${withTrace.id}`, settle: 3500 });
    await shoot(page, "activity-trace-full", { path: `/activity/${withTrace.id}`, full: true, settle: 3500 });
  } else {
    console.log("WARN no indexed events found, activity trace capture skipped");
  }
} else {
  console.log(`WARN evidence state ${statePath} missing, activity trace capture skipped`);
}

// Live API payloads, captured verbatim for the film's evidence panels.
for (const route of ["/api/health", "/api/overview"]) {
  const res = await page.request.get(`${APP_URL}${route}`);
  const body = await res.text();
  const name = route.replace(/\W+/g, "-").replace(/^-|-$/g, "");
  fs.writeFileSync(path.join(OUT, `${name}.json`), body);
  console.log(`api ${route} -> ${res.status()} ${body.length}b`);
}

await browser.close();
console.log("CAPTURE_DONE");
