
import { test, expect } from "@playwright/test";

// Generate a different username for every test
const uniqueName = () =>
  `user_${Math.random().toString(36).slice(2, 10)}`;

async function submitForm(page, username, password, button) {
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: button }).click();
}

let username;

test.beforeEach(async ({ page }) => {
  username = uniqueName();

  await page.goto("/#/register");

  await submitForm(page, username, "secret123", "Register");

  await expect(page.getByRole("alert")).toHaveText(
    `Account created for ${username}. Please log in.`
  );
});

// Happy path
test("registered user can log in", async ({ page }) => {
  await submitForm(page, username, "secret123", "Log in");

  await expect(page).toHaveURL(/#\/welcome$/);

  await expect(
    page.getByRole("heading", { name: `Welcome, ${username}!` })
  ).toBeVisible();
});

// Sad path
test("login with invalid credentials shows an error", async ({ page }) => {
  await submitForm(page, username, "wrong-pass1", "Log in");

  await expect(page.getByRole("alert")).toHaveText(
    "Invalid username or password"
  );

  await expect(page).toHaveURL(/#\/login$/);

  await expect(
    page.getByRole("heading", { name: "Welcome" })
  ).toBeHidden();
});
