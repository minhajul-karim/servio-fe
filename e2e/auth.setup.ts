import { mkdir, writeFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { loginWithOtp, randomUser, registerAndVerify } from "./support/users";

test("register, verify and log in", async ({ page }) => {
  const user = randomUser();

  await registerAndVerify(page, user);
  await loginWithOtp(page, user);
  await expect(
    page.getByRole("heading", { name: `Welcome, ${user.name}` }),
  ).toBeVisible();
  await mkdir("e2e/.auth", { recursive: true });
  await writeFile(
    "e2e/.auth/credentials.json",
    `${JSON.stringify(user, null, 2)}\n`,
  );
  await page.context().storageState({ path: "e2e/.auth/user.json" });
});
