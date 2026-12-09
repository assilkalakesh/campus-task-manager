
import { test, expect } from "@playwright/test";

const uniqueName = () =>
  `user_${Math.random().toString(36).slice(2, 10)}`;

let username;

test.beforeEach(async ({ page }) => {
  username = uniqueName();

  await page.goto("/");

  // Open registration form
  await page.getByRole("button", { name: "Register" }).click();

  // Register a new user
  await page.getByPlaceholder("Enter your username").fill(username);
  await page.getByPlaceholder("Enter your password").fill("secret123");
  await page.getByRole("button", { name: "Create Account" }).click();

  // Registration automatically opens the dashboard
  await expect(
    page.getByText(`Welcome, ${username}!`)
  ).toBeVisible();

  // Log out before testing login
  await page.getByRole("button", { name: "Logout" }).click();
});

test("registered user can log in", async ({ page }) => {
  await page.getByPlaceholder("Enter your username").fill(username);
  await page.getByPlaceholder("Enter your password").fill("secret123");
  await page.getByRole("button", { name: "Login" }).click();

  await expect(
    page.getByText(`Welcome, ${username}!`)
  ).toBeVisible();
});

test("login with invalid credentials shows an error", async ({ page }) => {
  await page.getByPlaceholder("Enter your username").fill(username);
  await page.getByPlaceholder("Enter your password").fill("wrong-pass1");
  await page.getByRole("button", { name: "Login" }).click();

  await expect(
    page.locator(".error")
  ).toHaveText("Invalid username or password.");
});
