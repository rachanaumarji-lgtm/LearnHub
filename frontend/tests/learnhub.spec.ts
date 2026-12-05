
import { test, expect } from "@playwright/test";

test("homepage loads", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByText("LearnHub", { exact: true }).first(),
  ).toBeVisible();
});

test("login page loads", async ({ page }) => {
  await page.goto("/login");

  await expect(
    page.locator('input[type="email"]'),
  ).toBeVisible();

  await expect(
    page.locator('input[type="password"]'),
  ).toBeVisible();
});

test("registration page loads", async ({ page }) => {
  await page.goto("/register");

  await expect(
    page.locator('input[type="email"]'),
  ).toBeVisible();
});

test("learning requires authentication", async ({ page }) => {
  await page.goto("/learn");

  await expect(
    page.getByText(
      "Sign in to view your enrolled courses.",
    ),
  ).toBeVisible();
});

test("admin page blocks anonymous users", async ({ page }) => {
  await page.goto("/admin/analytics");

  await expect(
    page.getByText("Admin Access Required"),
  ).toBeVisible();
});
