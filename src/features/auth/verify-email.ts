import "server-only";

import { apiFetch } from "@/lib/api/client";

export async function verifyEmailToken(
  token: string,
): Promise<"success" | "invalid" | "rate-limited"> {
  const result = await apiFetch(
    `/api/auth/verify-email?token=${encodeURIComponent(token)}`,
    { method: "GET" },
  );

  if (result.ok) {
    return "success";
  }

  if (result.status === 429) {
    return "rate-limited";
  }

  return "invalid";
}
