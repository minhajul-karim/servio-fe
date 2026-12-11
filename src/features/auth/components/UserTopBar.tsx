import Link from "next/link";

import { logout } from "@/features/auth/actions";

interface UserTopBarProps {
  user: { name: string };
}

function initialsFor(name: string): string {
  return name
    .split(" ")
    .filter((part) => {
      return part.length > 0;
    })
    .slice(0, 2)
    .map((part) => {
      return part.charAt(0).toUpperCase();
    })
    .join("");
}

export function UserTopBar({ user }: UserTopBarProps) {
  return (
    <header className="border-b-[1.5px] border-border bg-white">
      <div className="mx-auto flex max-w-[1040px] items-center justify-between px-6 py-3.5">
        <Link
          href="/"
          className="text-[22px] font-extrabold tracking-[-0.02em] text-foreground"
        >
          servio
          <span
            aria-hidden="true"
            className="ml-[3px] inline-block size-2.5 rounded-full bg-highlight"
          />
        </Link>
        <div className="flex items-center gap-3.5 text-sm">
          <span className="hidden sm:inline">{user.name}</span>
          <span
            aria-hidden="true"
            className="grid size-[34px] place-items-center rounded-full bg-primary text-sm font-bold text-white"
          >
            {initialsFor(user.name)}
          </span>
          <form action={logout}>
            <button
              type="submit"
              className="text-primary underline-offset-4 hover:underline"
            >
              Log out
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
