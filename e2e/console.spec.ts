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

test("the native scrollbar chrome is hidden on every route while scrolling still works", async ({ page }) => {
  for (const route of ["/", "/activity", "/simulation", "/integrate"]) {
    await page.goto(route);
    const chrome = await page.evaluate(() => {
      const html = getComputedStyle(document.documentElement);
      const webkitHidden = getComputedStyle(document.documentElement, "::-webkit-scrollbar").width === "0px";
      return { scrollbarWidth: html.scrollbarWidth, webkitHidden };
    });
    expect(chrome.scrollbarWidth).toBe("none");
    expect(chrome.webkitHidden).toBe(true);
    await page.mouse.wheel(0, 600);
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await page.evaluate(() => window.scrollTo(0, 0));
  }
});

test("desktop shows the primary nav and never the mobile menu button", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeHidden();
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).not.toBe("hidden");
});

test("the footer art field and coded ribbon band never overlap", async ({ page }) => {
  await page.goto("/");
  const zones = await page.evaluate(() => {
    const rect = (selector: string) => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const box = element.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, height: box.height };
    };
    return {
      band: rect(".footer-ribbon-zone"),
      ribbons: rect(".footer-ribbon-zone svg"),
      art: rect(".footer-art-field"),
      scene: rect(".footer-art-field .footer-scene"),
      artImage: rect(".footer-art-field .footer-scene img"),
      colophon: rect(".footer-art-field .colophon"),
    };
  });
  expect(zones.band).not.toBeNull();
  expect(zones.art).not.toBeNull();
  expect(zones.band!.bottom).toBeLessThanOrEqual(zones.art!.top + 1);
  expect(zones.ribbons!.bottom).toBeLessThanOrEqual(zones.scene!.top + 1);
  expect(zones.artImage!.top).toBeGreaterThanOrEqual(zones.scene!.top - 1);
  expect(zones.colophon!.top).toBeLessThan(zones.art!.bottom + 1);
});

test("the navigation drawer opens visibly, locks the page, and fully releases the lock on close", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open navigation menu" });
  await expect(menu).toBeVisible();
  await menu.click();

  const drawer = page.getByRole("dialog", { name: "Navigation" });
  await expect(drawer).toBeVisible();
  const backdrop = page.getByRole("button", { name: "Close navigation backdrop" });
  await expect(backdrop).toBeVisible();

  // The sheet must actually occupy the viewport, not sit behind an invisible backdrop.
  const sheet = await drawer.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return { width: box.width, height: box.height, top: box.top, left: box.left, display: style.display, visibility: style.visibility, opacity: style.opacity, zIndex: style.zIndex };
  });
  expect(sheet.width).toBeGreaterThan(100);
  expect(sheet.height).toBeGreaterThan(100);
  expect(sheet.display).not.toBe("none");
  expect(sheet.visibility).toBe("visible");
  expect(Number(sheet.opacity)).toBeGreaterThan(0.5);
  expect(Number(sheet.zIndex)).toBeGreaterThan(50);
  expect(sheet.left).toBeLessThan(390);
  expect(sheet.top).toBeLessThan(844);

  // While open the page is intentionally locked.
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");

  // Closing restores scrolling in the same session, with no reload required.
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test("reduced motion keeps coded ribbons static and controls retain touch size", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const animation = await page.locator(".ribbon-path").first().evaluate((element) => getComputedStyle(element).animationName);
  expect(animation).toBe("none");
  const heights = await page.locator("header button:visible, header a:visible").evaluateAll((elements) => elements.map((element) => Math.round(element.getBoundingClientRect().height)));
  expect(heights.every((height) => height >= 44)).toBe(true);
});
