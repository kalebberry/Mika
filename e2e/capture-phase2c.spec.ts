import { test, expect } from "@playwright/test";
import * as path from "node:path";
import * as fs from "node:fs";

test.use({ channel: "msedge" });

const ARTIFACT_DIR = "C:/Users/kaleb/.gemini/antigravity-cli/brain/251bf911-c3f7-449b-85f0-fc7de83cbd57/screenshots";

test.beforeAll(() => {
  if (!fs.existsSync(ARTIFACT_DIR)) {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  }
});

test("Capture Phase 2C Screenshots", async ({ page }) => {
  // 1. Desktop Overview (1280x800)
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".safe-card")).toBeVisible({ timeout: 15000 });
  // Wait a moment for any render transitions
  await page.waitForTimeout(600);
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "desktop-overview.png"),
    fullPage: false,
  });

  // 2. Desktop Plan with an expanded living expense row (1280x800)
  const mainNav = page.locator('nav[aria-label="Main navigation"]');
  const planNavBtn = mainNav.getByRole("button", { name: "Plan", exact: true });
  await expect(planNavBtn).toBeVisible({ timeout: 5000 });
  await planNavBtn.click();
  await expect(page.locator(".plan-workspace")).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(600);

  // Expand the first living expense row (e.g. Groceries)
  const livingRow = page
    .locator('.allocation-section:has(#heading-living) .row-main-bar')
    .first();
  await expect(livingRow).toBeVisible({ timeout: 5000 });
  await livingRow.click();
  await page.waitForTimeout(500);
  await expect(page.locator(".row-drawer")).toBeVisible({ timeout: 5000 });
  await page.evaluate(() => window.scrollBy(0, 450));
  await page.waitForTimeout(400);

  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "desktop-plan-expanded.png"),
    fullPage: false,
  });

  // 3. Mobile Overview (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  const overviewNavBtn = mainNav.getByRole("button", { name: /Overview/i });
  await overviewNavBtn.click();
  await page.waitForTimeout(600);
  await expect(page.locator(".safe-card")).toBeVisible({ timeout: 5000 });
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "mobile-overview.png"),
    fullPage: false,
  });

  // 4. Mobile Plan (390x844) with bill row expanded
  await planNavBtn.click();
  await page.waitForTimeout(600);
  await expect(page.locator(".plan-workspace")).toBeVisible({ timeout: 5000 });
  const firstBillRow = page.locator('.allocation-section:has(#heading-bills) .row-main-bar').first();
  await firstBillRow.click();
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "mobile-plan.png"),
    fullPage: false,
  });
});
