import "server-only";

import { z } from "zod";

const parsedApiBaseUrl = z.url().safeParse(process.env.API_BASE_URL);

if (!parsedApiBaseUrl.success) {
  throw new Error(
    "API_BASE_URL env var is required and must be a valid URL. Set API_BASE_URL in .env.local (see .env.example).",
  );
}

export const env = {
  apiBaseUrl: parsedApiBaseUrl.data.replace(/\/+$/, ""),
};
