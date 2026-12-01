import { existsSync } from "node:fs";
import { reconcileOnce } from "../lib/evidence/indexer";

if (existsSync(".env")) process.loadEnvFile(".env");
const report = await reconcileOnce();
console.log(JSON.stringify(report, null, 2));
if (report.errors.length) process.exitCode = 1;
