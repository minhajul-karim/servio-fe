"use client";

import Link from "next/link";

export default function ErrorPage({
  error,
}: {
  error: Error & { digest?: string };
}) {
  return (
    <main className="grid min-h-screen place-items-center px-4 py-12">
      <div className="w-full max-w-[400px]">
        <h1 className="mb-1.5 text-[32px] leading-[1.2] font-extrabold tracking-[-0.025em]">
          Something went wrong
        </h1>
        <p className="mb-7 text-muted-foreground">{error.message}</p>
        <Link
          href="/login"
          className="inline-flex h-[50px] items-center justify-center rounded-full bg-primary px-7 text-base font-bold text-primary-foreground hover:bg-[#1F4D2C]"
        >
          Log in
        </Link>
      </div>
    </main>
  );
}
