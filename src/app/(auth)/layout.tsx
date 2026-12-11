import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-screen md:grid-cols-[5fr_6fr]">
      <aside className="flex flex-col justify-between gap-4 bg-primary p-5 text-[#EAF2EA] md:p-10">
        <Link
          href="/login"
          className="text-[26px] font-extrabold tracking-[-0.02em] text-white"
        >
          servio
          <span
            aria-hidden="true"
            className="ml-[3px] inline-block size-2.5 rounded-full bg-highlight"
          />
        </Link>
        <div>
          <p className="max-w-[14ch] text-[22px] leading-[1.12] font-bold tracking-[-0.02em] text-white md:text-[38px]">
            Your usual order, from the branch down the road.
          </p>
          <p className="mt-4 hidden text-sm text-[#CFE0CF] md:block">
            Fresh menus from every Servio restaurant near you.
          </p>
        </div>
      </aside>
      <main className="grid place-items-center px-4 pt-7 pb-24 md:px-6 md:py-12">
        <div className="w-full max-w-[400px]">{children}</div>
      </main>
    </div>
  );
}
