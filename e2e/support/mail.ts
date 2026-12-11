import { expect } from "@playwright/test";

export interface StoredEmail {
  to: string[];
  subject: string;
  html: string;
  receivedAt: string;
}

const inboxBase = (
  process.env.FAKE_INBOX_URL ?? "http://localhost:4010"
).replace(/\/+$/, "");

function isStoredEmail(value: unknown): value is StoredEmail {
  if (!value || typeof value !== "object") {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    Array.isArray(record.to) &&
    record.to.every((entry: unknown) => {
      return typeof entry === "string";
    }) &&
    typeof record.subject === "string" &&
    typeof record.html === "string" &&
    typeof record.receivedAt === "string"
  );
}

async function listEmails(email: string): Promise<StoredEmail[]> {
  const response = await fetch(
    `${inboxBase}/emails?to=${encodeURIComponent(email)}`,
  );

  if (!response.ok) {
    throw new Error(`fake inbox responded ${response.status}`);
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    return [];
  }

  return data.filter(isStoredEmail);
}

function stripTags(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractOtp(html: string): string | undefined {
  const text = stripTags(html);
  const nearCode = /code is\D*(\d{6})\b/i.exec(text);

  if (nearCode?.[1]) {
    return nearCode[1];
  }

  return /\b\d{6}\b/.exec(text)?.[0];
}

function extractLink(html: string, pathPrefix: string): string | undefined {
  const hrefs: string[] = [];

  for (const match of html.matchAll(/href="([^"]+)"/g)) {
    if (match[1]) {
      hrefs.push(match[1]);
    }
  }

  for (const href of hrefs.reverse()) {
    if (href.includes(pathPrefix)) {
      const cleaned = href.replace(/&amp;/g, "&");

      return cleaned.startsWith("/")
        ? `http://localhost:3100${cleaned}`
        : cleaned;
    }
  }

  return undefined;
}

export async function waitForOtp(email: string): Promise<string> {
  let code = "";

  await expect
    .poll(
      async () => {
        const emails = await listEmails(email);

        for (const stored of [...emails].reverse()) {
          const found = extractOtp(stored.html);

          if (found) {
            code = found;
            break;
          }
        }

        return code;
      },
      { timeout: 30_000, intervals: [250, 500, 1000] },
    )
    .not.toBe("");

  return code;
}

export async function waitForLink(
  email: string,
  pathPrefix: string,
): Promise<string> {
  let link = "";

  await expect
    .poll(
      async () => {
        const emails = await listEmails(email);

        for (const stored of [...emails].reverse()) {
          const found = extractLink(stored.html, pathPrefix);

          if (found) {
            link = found;
            break;
          }
        }

        return link;
      },
      { timeout: 30_000, intervals: [250, 500, 1000] },
    )
    .not.toBe("");

  return link;
}

export async function resetInbox(): Promise<void> {
  const response = await fetch(`${inboxBase}/__reset`, { method: "POST" });

  if (!response.ok) {
    throw new Error(`fake inbox responded ${response.status}`);
  }
}

export async function failNextSend(): Promise<void> {
  const response = await fetch(`${inboxBase}/__fail-next`, {
    method: "POST",
  });

  if (!response.ok) {
    throw new Error(`fake inbox responded ${response.status}`);
  }
}
