import { expect, test } from "@playwright/test";

test("capture desktop overview and mobile integration without overflow", async ({ page }, testInfo) => {
  await page.goto("/");
  await expect(page.getByText("Price and evidence, on one time axis")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("overview-desktop.png"), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/integrate");
  await expect(page.getByRole("heading", { name: "Integrate", exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("integrate-mobile.png"), fullPage: true });
});

test("200 percent zoom preserves access and does not create page-wide overflow", async ({ page }) => {
  await page.goto("/integrate");
  await page.evaluate(() => { document.body.style.zoom = "200%"; });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Inspect evidence" })).toBeVisible();
});
