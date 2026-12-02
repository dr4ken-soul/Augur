import { test } from "@playwright/test";

test("capture fixes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "test-results/fix-desktop-hero.png" });
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(700);
  await page.screenshot({ path: "test-results/fix-desktop-footer.png" });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: "test-results/fix-mobile-menu.png" });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(700);
  await page.screenshot({ path: "test-results/fix-mobile-footer.png" });
});
