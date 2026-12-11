import "server-only";

import { cache } from "react";

import { getAccessToken } from "@/features/auth/session";
import { apiFetch } from "@/lib/api/client";
import type { components } from "@/lib/api/schema";

type User = components["schemas"]["User"];

type CurrentUser = Pick<User, "id" | "name" | "email">;

export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const accessToken = await getAccessToken();

  if (!accessToken) {
    return null;
  }

  const result = await apiFetch<User>("/api/auth/me", {
    method: "GET",
    accessToken,
  });

  if (!result.ok) {
    return null;
  }

  const { id, name, email } = result.data;

  return { id, name, email };
});
