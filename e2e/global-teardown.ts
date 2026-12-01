import { rm } from "node:fs/promises";

export default async function teardown() {
  await rm(".augur-data", { recursive: true, force: true });
}
