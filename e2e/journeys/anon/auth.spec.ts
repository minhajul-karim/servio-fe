import { expect, test } from "@playwright/test";

import { waitForLink, waitForOtp } from "../../support/mail";
import {
  enterOtp,
  loginWithOtp,
  randomUser,
  registerAndVerify,
} from "../../support/users";

test("register, verify, log in with a code, and reject a taken email", async ({
  page,
}) => {
  const user = randomUser();

  await registerAndVerify(page, user);
  await page.goto("/register");
  await page.getByLabel("Name", { exact: true }).fill(user.name);
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByText("That email already has an account"),
  ).toBeVisible();
  await loginWithOtp(page, user);
  await expect(
    page.getByRole("heading", { name: `Welcome, ${user.name}` }),
  ).toBeVisible();
});

// Wrong-password rejection is asserted here (old password) and in the change-password journey; the backend allows 10 failed login/code/change attempts per 15 minutes in total.
test("forgot password, reset, then log in with the new password", async ({
  page,
}) => {
  const user = randomUser();
  const newPassword = "brand-new-horse-42";

  await registerAndVerify(page, user);
  await page.goto("/forgot-password");
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(
    page.getByRole("heading", { name: "Check your inbox" }),
  ).toBeVisible();
  const link = await waitForLink(user.email, "/reset-password?token=");

  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: "Choose a new password" }),
  ).toBeVisible();
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(
    page.getByRole("heading", { name: "Password updated" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Log in" }).click();
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Invalid email or password")).toBeVisible();
  await loginWithOtp(page, { email: user.email, password: newPassword });
  await expect(
    page.getByRole("heading", { name: `Welcome, ${user.name}` }),
  ).toBeVisible();
});

test("five wrong codes lock login", async ({ page }) => {
  const user = randomUser();

  await registerAndVerify(page, user);
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(
    page.getByRole("heading", { name: "Check your email" }),
  ).toBeVisible();
  const actualCode = await waitForOtp(user.email);
  const wrongCode = actualCode === "000000" ? "111111" : "000000";

  for (let attempt = 0; attempt < 5; attempt += 1) {
    await enterOtp(page, wrongCode);
    await page.getByRole("button", { name: "Verify" }).click();

    if (attempt < 4) {
      await expect(
        page.getByText("That code isn't right. Check the email and try again."),
      ).toBeVisible();
    }
  }

  await expect(page.getByText("Too many wrong codes")).toBeVisible();
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Too many wrong codes")).toBeVisible();
  await expect(page.getByText(/Try again in \d+ minutes/)).toBeVisible();
});
