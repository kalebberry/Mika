import { test, expect } from "@playwright/test";
import * as path from "node:path";
import * as fs from "node:fs";
import { demo } from "../src/model";

test.use({ channel: "msedge" });

const ARTIFACT_DIR = "C:/Users/kaleb/.gemini/antigravity-cli/brain/251bf911-c3f7-449b-85f0-fc7de83cbd57/screenshots";

test.beforeAll(() => {
  if (!fs.existsSync(ARTIFACT_DIR)) {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
  }
});

test("Capture Koshi v0.2.0 Editorial Overview Screenshots", async ({ page }) => {
  // -------------------------------------------------------------
  // Scenario 1: Normal Financial Conditions
  // -------------------------------------------------------------
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForLoadState("networkidle");

  // Verify Safe to Spend hero is present and positive
  await expect(page.locator(".safe-hero")).toBeVisible({ timeout: 15000 });
  // Expand the ledger breakdown to show transparent calculation
  await page.locator(".disclosure-toggle-btn").click();
  await page.waitForTimeout(500);

  // 1. Desktop Normal (1280x800)
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "normal-desktop.png"),
    fullPage: false,
  });

  // 2. Tablet Normal (820x1180)
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "normal-tablet.png"),
    fullPage: false,
  });

  // 3. Mobile Normal (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "normal-mobile.png"),
    fullPage: false,
  });

  // -------------------------------------------------------------
  // Scenario 2: Genuine Shortfall Conditions
  // -------------------------------------------------------------
  const shortfallState = demo();
  shortfallState.accounts = shortfallState.accounts.map((a: any) =>
    a.type === "checking" ? { ...a, balance: 10000, opening: 10000 } : a
  );
  shortfallState.opening = 10000;
  shortfallState.transactions = shortfallState.transactions.filter(
    (t: any) => t.category !== "Income"
  );

  await page.evaluate((stateData) => {
    localStorage.setItem("budget-companion-v1", JSON.stringify(stateData));
  }, shortfallState);

  await page.reload();
  await page.waitForLoadState("networkidle");

  // Wait for critical shortfall alert banner to appear
  await expect(page.locator(".critical-shortfall-banner")).toBeVisible({ timeout: 10000 });
  // Open calculation breakdown in hero to show shortfall ledger
  await page.locator(".disclosure-toggle-btn").click();
  await page.waitForTimeout(500);

  // 4. Desktop Shortfall (1280x800)
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "shortfall-desktop.png"),
    fullPage: false,
  });

  // 5. Tablet Shortfall (820x1180)
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "shortfall-tablet.png"),
    fullPage: false,
  });

  // 6. Mobile Shortfall (390x844)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  await page.screenshot({
    path: path.join(ARTIFACT_DIR, "shortfall-mobile.png"),
    fullPage: false,
  });
});
