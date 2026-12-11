import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

const fontStub = { className: "", variable: "", style: { fontFamily: "" } };

vi.mock("next/font/google", () => ({
  Schibsted_Grotesk: () => fontStub,
}));

process.env.API_BASE_URL ??= "https://servio-be-lt5w.onrender.com";

afterEach(() => {
  cleanup();
});
