import { expect, type Page } from "@playwright/test";

import { waitForLink, waitForOtp } from "./mail";

export interface E2EUser {
  name: string;
  email: string;
  password: string;
}

export function randomUser(): E2EUser {
  const suffix = `${Date.now()}-${Math.floor(Math.random() * 1_000_000_000)}`;

  return {
    name: "E2E Tester",
    email: `e2e-${suffix}@example.com`,
    password: "correct-horse-42",
  };
}

export async function enterOtp(page: Page, code: string): Promise<void> {
  const characters = code.split("");

  for (let index = 0; index < characters.length; index += 1) {
    const digit = page.getByLabel(`Digit ${index + 1}`, { exact: true });

    await digit.click();
    await digit.pressSequentially(characters[index] ?? "");
  }
}

export async function registerAndVerify(
  page: Page,
  user: E2EUser,
): Promise<void> {
  await page.goto("/register");
  await page.getByLabel("Name", { exact: true }).fill(user.name);
  await page.getByLabel("Email", { exact: true }).fill(user.email);
  await page.getByLabel("Password", { exact: true }).fill(user.password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByRole("heading", { name: "Check your inbox" }),
  ).toBeVisible();
  const link = await waitForLink(user.email, "/verify-email?token=");

  await page.goto(link);
  await expect(
    page.getByRole("heading", { name: "Email verified" }),
  ).toBeVisible();
}

export async function loginWithOtp(
  page: Page,
  credentials: { email: string; password: string },
): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email", { exact: true }).fill(credentials.email);
  await page.getByLabel("Password", { exact: true }).fill(credentials.password);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(
    page.getByRole("heading", { name: "Check your email" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/login\/code$/);
  const code = await waitForOtp(credentials.email);

  await enterOtp(page, code);
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(page).toHaveURL(/\/$/);
}
