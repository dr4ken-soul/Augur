import { expect, test } from "@playwright/test";

test("capture every console composition at desktop and mobile widths", async ({ page }, testInfo) => {
  for (const [name, route] of [["home", "/"], ["activity", "/activity"], ["trace", `/activity/0x${"11".repeat(32)}`], ["simulation", "/simulation"], ["integrate", "/integrate"]] as const) {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${name}-desktop.png`), fullPage: true });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [name, route] of [["home", "/"], ["activity", "/activity"], ["simulation", "/simulation"], ["integrate", "/integrate"]] as const) {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath(`${name}-mobile.png`), fullPage: true });
  }
});

test("normal motion links hero and footer scenes to real scroll progress", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.getByText("Model evidence")).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await page.waitForTimeout(800);
  const heroProgress = await page.locator(".signal-stage").evaluate((element) => Number(element.style.getPropertyValue("--scroll-progress")));
  const footerProgress = await page.locator("[data-footer-scene]").evaluate((element) => Number(element.style.getPropertyValue("--footer-progress")));
  expect(heroProgress).toBeGreaterThan(0.9);
  expect(footerProgress).toBeGreaterThan(0);
  const footerImage = page.locator(".footer-scene img");
  await expect(footerImage).toBeVisible();
  await page.waitForFunction(() => {
    const image = document.querySelector<HTMLImageElement>(".footer-scene img");
    return image && image.naturalWidth > 0;
  });
  expect(await footerImage.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText(/Reference #13/)).toHaveCount(0);
});

test("200 percent zoom preserves access and does not create page-wide overflow", async ({ page }) => {
  await page.goto("/integrate");
  await page.evaluate(() => { document.body.style.zoom = "200%"; });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Inspect evidence" })).toBeVisible();
});
