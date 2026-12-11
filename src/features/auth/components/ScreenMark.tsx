interface ScreenMarkProps {
  kind: "ok" | "mail" | "error";
}

const kindClasses: Record<ScreenMarkProps["kind"], string> = {
  ok: "bg-[#DDEEDF] text-[#2E6B3F]",
  mail: "bg-[#FDF1D6] text-[#8A5A00]",
  error: "bg-[#FBE3E0] text-[#B42318]",
};

export function ScreenMark({ kind }: ScreenMarkProps) {
  return (
    <div
      aria-hidden="true"
      className={`mb-[22px] grid size-14 place-items-center rounded-full ${kindClasses[kind]}`}
    >
      {kind === "ok" ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.4}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-7"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      ) : kind === "mail" ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-7"
        >
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="M4 7l8 6 8-6" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-7"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5.5M12 16.5v.01" />
        </svg>
      )}
    </div>
  );
}
