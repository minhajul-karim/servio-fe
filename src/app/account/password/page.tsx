import type { Metadata } from "next";

import { ChangePasswordForm } from "@/features/auth/components/ChangePasswordForm";

export const metadata: Metadata = {
  title: "Change password",
};

export default function ChangePasswordPage() {
  return (
    <div className="max-w-[480px] rounded-[14px] border-[1.5px] border-border bg-card p-7">
      <ChangePasswordForm />
    </div>
  );
}
