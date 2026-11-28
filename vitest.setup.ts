import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

const fontStub = { className: "", variable: "", style: { fontFamily: "" } };

vi.mock("next/font/google", () => ({
  Schibsted_Grotesk: () => fontStub,
}));

afterEach(() => {
  cleanup();
});
