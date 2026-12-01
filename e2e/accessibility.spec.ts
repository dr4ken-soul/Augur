import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routes = ["/", "/activity", `/activity/0x${"11".repeat(32)}`, "/simulation", "/integrate"];

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  for (const route of routes) {
    test(`WCAG AA audit ${route} at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(route);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

test("desktop chart and assessment rail do not overlap", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByText("Model evidence")).toBeVisible();
  const chart = await page.locator("section[aria-labelledby='instrument-heading'] .grid > div").first().boundingBox();
  const rail = await page.locator("section[aria-labelledby='instrument-heading'] aside").boundingBox();
  expect(chart).not.toBeNull();
  expect(rail).not.toBeNull();
  expect(rail!.x).toBeGreaterThanOrEqual(chart!.x + chart!.width - 1);
  expect(rail!.y).toBeGreaterThanOrEqual(chart!.y - 1);
});

test("interactive controls meet the 44px target across desktop routes", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const route of routes) {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const undersized = await page.locator("button:visible, a:visible, input:visible, select:visible, summary:visible").evaluateAll((elements) => elements.flatMap((element) => {
      const rect = element.getBoundingClientRect();
      return rect.height < 43.5 ? [{ tag: element.tagName, text: element.textContent?.trim().slice(0, 60), height: rect.height }] : [];
    }));
    expect(undersized).toEqual([]);
  }
});
