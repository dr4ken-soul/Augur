import { expect, test } from "@playwright/test";

test("overview, activity, simulation and integration routes render real states", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Pause confirmed" })).toBeVisible();
  await expect(page.getByText("Price and evidence, on one time axis")).toBeVisible();
  await expect(page.getByText("Model evidence")).toBeVisible();
  await expect(page.getByText("Measured limits")).toBeVisible();
  await expect(page.getByText("Accessible price table")).toBeVisible();
  await page.getByText("Accessible price table").click();
  await expect(page.getByRole("cell", { name: "2,000", exact: true })).toBeVisible();

  await page.goto("/activity");
  await expect(page.getByRole("heading", { name: "Activity", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Episode 1" })).toBeVisible();
  await expect(page.getByRole("link", { name: "View full trace" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Preview", exact: true })).toBeFocused();

  await page.goto("/simulation");
  await expect(page.getByRole("heading", { name: "Simulation", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Prepare", exact: true }).click();
  await expect(page.getByText("Prepare the actual connection")).toBeVisible();
  await expect(page.getByText("Browser-injected wallets remain available.")).toBeVisible();

  await page.goto("/integrate");
  await expect(page.getByRole("heading", { name: "Integrate", exact: true })).toBeVisible();
  await page.getByRole("button", { name: /Destination Confirms outcome/ }).click();
  await expect(page.getByRole("heading", { name: "Authenticated callback and recovery", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Resume protocol" })).toBeDisabled();
  expect(errors).toEqual([]);
});

test("direct trace shows observed stages and separate observer timing state", async ({ page }) => {
  await page.goto(`/activity/0x${"11".repeat(32)}`);
  await expect(page.getByRole("heading", { name: "Episode 1" })).toBeVisible();
  await expect(page.getByText("Pause confirmed").first()).toBeVisible();
  await expect(page.getByText("Measurement unavailable")).toBeVisible();
  await expect(page.getByText("Origin observation")).toBeVisible();
  await expect(page.getByText("Reactive inference and request")).toBeVisible();
  await expect(page.getByText("Destination outcome")).toBeVisible();
});

test("mobile navigation traps and returns focus, and no page-wide overflow appears", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.click();
  await expect(page.getByRole("dialog", { name: "Navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(menu).toBeFocused();
  for (const route of ["/", "/activity", "/simulation", "/integrate"]) {
    await page.goto(route);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  }
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/integrate");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});

test("reduced motion keeps coded ribbons static and controls retain touch size", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const animation = await page.locator(".ribbon-path").first().evaluate((element) => getComputedStyle(element).animationName);
  expect(animation).toBe("none");
  const heights = await page.locator("header button:visible, header a:visible").evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().height)));
  expect(heights.every((height) => height >= 44)).toBe(true);
});
