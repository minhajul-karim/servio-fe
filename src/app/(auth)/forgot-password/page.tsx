import type { Metadata } from "next";

import { ForgotForm } from "@/features/auth/components/ForgotForm";

export const metadata: Metadata = {
  title: "Reset your password",
};

export default function ForgotPasswordPage() {
  return <ForgotForm />;
}
