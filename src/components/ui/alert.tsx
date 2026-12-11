import { cn } from "@/lib/utils";

type AlertVariant = "error" | "warning" | "info" | "success";

interface AlertProps {
  variant?: AlertVariant;
  title?: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const variantClasses: Record<AlertVariant, string> = {
  error: "bg-[#FBE3E0] text-destructive",
  warning: "bg-[#FDF1D6] text-[#8A5A00]",
  info: "bg-[#E1EAF7] text-[#244F8F]",
  success: "bg-[#DDEEDF] text-[#1F4D2C]",
};

function AlertIcon({ variant }: { variant: AlertVariant }) {
  const commonProps = {
    "aria-hidden": true,
    focusable: false,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: "mt-0.5 size-5 shrink-0",
  } as const;

  if (variant === "error") {
    return (
      <svg {...commonProps}>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v4" />
        <path d="M12 16h.01" />
      </svg>
    );
  }

  if (variant === "warning") {
    return (
      <svg {...commonProps}>
        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </svg>
    );
  }

  if (variant === "success") {
    return (
      <svg {...commonProps}>
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    );
  }

  return (
    <svg {...commonProps}>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  );
}

function Alert({
  variant = "info",
  title,
  children,
  action,
  className,
}: AlertProps) {
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      data-slot="alert"
      className={cn(
        "flex items-start gap-3 rounded-[10px] px-4 py-3 text-sm",
        variantClasses[variant],
        className,
      )}
    >
      <AlertIcon variant={variant} />
      <div className="min-w-0 flex-1">
        {title ? <div className="font-bold">{title}</div> : null}
        {children ? <div>{children}</div> : null}
      </div>
      {action}
    </div>
  );
}

export { Alert, type AlertProps, type AlertVariant };
