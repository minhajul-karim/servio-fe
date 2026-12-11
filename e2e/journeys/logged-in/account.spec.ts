import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import {
  loginWithOtp,
  randomUser,
  registerAndVerify,
} from "../../support/users";

interface SetupCredentials {
  name: string;
  email: string;
  password: string;
}

function parseCredentials(raw: string): SetupCredentials {
  const data: unknown = JSON.parse(raw);

  if (!data || typeof data !== "object") {
    throw new Error("setup credentials are missing");
  }

  const record = data as Record<string, unknown>;

  if (
    typeof record.name !== "string" ||
    typeof record.email !== "string" ||
    typeof record.password !== "string"
  ) {
    throw new Error("setup credentials are missing");
  }

  return {
    name: record.name,
    email: record.email,
    password: record.password,
  };
}

test("change password, then the old password fails and the new one works", async ({
  page,
}) => {
  const user = randomUser();
  const newPassword = "changed-horse-42";

  await page.context().clearCookies();
  await registerAndVerify(page, user);
  await loginWithOtp(page, user);
  await expect(
    page.getByRole("heading", { name: `Welcome, ${user.name}` }),
  ).toBeVisible();
  await page.goto("/account/password");
  await page
    .getByLabel("Current password", { exact: true })
    .fill("not-the-password-1");
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(
    page.getByText("That's not your current password."),
  ).toBeVisible();
  await page
    .getByLabel("Current password", { exact: true })
    .fill(user.password);
  await page.getByLabel("New password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(
    page.getByText("Pick a password different from your current one."),
  ).toBeVisible();
  await page
    .getByLabel("Current password", { exact: true })
    .fill(user.password);
  await page.getByLabel("New password", { exact: true }).fill(newPassword);
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Password updated")).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Invalid email or password")).toBeVisible();
  await loginWithOtp(page, { email: user.email, password: newPassword });
  await expect(
    page.getByRole("heading", { name: `Welcome, ${user.name}` }),
  ).toBeVisible();
});

test("logout sends protected pages to login with next", async ({ page }) => {
  const raw = await readFile("e2e/.auth/credentials.json", "utf8");
  const credentials = parseCredentials(raw);

  await page.goto("/account/password");
  await expect(page.getByText(credentials.name).first()).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Change password" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/account/password");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount%2Fpassword$/);
  await page.goto("/");
  await expect(page).toHaveURL(/\/login\?next=%2F$/);
});
