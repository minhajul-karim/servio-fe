import type { Metadata } from "next";

import { RegisterForm } from "@/features/auth/components/RegisterForm";

export const metadata: Metadata = {
  title: "Create your account",
};

export default function RegisterPage() {
  return (
    <>
      <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
        Create your account
      </h1>
      <p className="mb-7 text-muted-foreground">
        Order ahead and keep your favourites in one place.
      </p>
      <RegisterForm />
    </>
  );
}
