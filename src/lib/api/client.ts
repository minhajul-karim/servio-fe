import { env } from "@/lib/env";

export type ApiResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      status: number;
      code?: string;
      message: string;
      retryAfterSeconds?: number;
      details?: Record<string, string[] | undefined>;
    };

export interface ApiFetchInit {
  method?: string;
  body?: unknown;
  accessToken?: string;
  timeoutMs?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseDetails(
  value: unknown,
): Record<string, string[] | undefined> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const details: Record<string, string[] | undefined> = {};

  for (const [key, entry] of Object.entries(value)) {
    if (Array.isArray(entry)) {
      details[key] = entry.filter((item): item is string => {
        return typeof item === "string";
      });
    }
  }

  if (Object.keys(details).length === 0) {
    return undefined;
  }

  return details;
}

function isTimeoutError(error: unknown): boolean {
  return (
    (error instanceof DOMException || error instanceof Error) &&
    (error.name === "TimeoutError" || error.name === "AbortError")
  );
}

async function parseJsonBody(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return undefined;
  }
}

export async function apiFetch<T>(
  path: string,
  init?: ApiFetchInit,
): Promise<ApiResult<T>> {
  const url = `${env.apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
  const headers: Record<string, string> = {};
  const hasBody = init?.body !== undefined;

  if (hasBody) {
    headers["Content-Type"] = "application/json";
  }

  if (init?.accessToken) {
    headers.Authorization = `Bearer ${init.accessToken}`;
  }

  let response: Response;

  try {
    response = await fetch(url, {
      method: init?.method,
      headers,
      body: hasBody ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(init?.timeoutMs ?? 60000),
      cache: "no-store",
    });
  } catch (error) {
    if (isTimeoutError(error)) {
      return {
        ok: false,
        status: 0,
        message: "The server took too long to respond. Please try again.",
      };
    }

    return {
      ok: false,
      status: 0,
      message:
        "Couldn't reach the server. Check your connection and try again.",
    };
  }

  if (response.status === 204) {
    return { ok: true, data: undefined as T };
  }

  const body: unknown = await parseJsonBody(response);

  if (response.ok) {
    return { ok: true, data: body as T };
  }

  const record: Record<string, unknown> = isRecord(body) ? body : {};

  const message =
    typeof record.message === "string" && record.message
      ? record.message
      : "Something went wrong. Please try again.";

  const result: Extract<ApiResult<T>, { ok: false }> = {
    ok: false,
    status: response.status,
    message,
  };

  if (typeof record.code === "string") {
    result.code = record.code;
  }

  if (typeof record.retryAfterSeconds === "number") {
    result.retryAfterSeconds = record.retryAfterSeconds;
  }

  const details = parseDetails(record.details);

  if (details) {
    result.details = details;
  }

  return result;
}
