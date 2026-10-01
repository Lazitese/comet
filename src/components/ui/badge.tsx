import React from "react";
import { cn } from "@/lib/utils";

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | "default"
    | "secondary"
    | "outline"
    | "success"
    | "warning"
    | "danger"
    | "status";
  status?: string;
}

const statusConfig: Record<
  string,
  { dot: string; text: string; label?: string }
> = {
  ACTIVE: { dot: "bg-gs-green", text: "text-gs-green" },
  COMPLETED: { dot: "bg-gs-green", text: "text-gs-green" },
  CHECKED_IN: { dot: "bg-gs-green", text: "text-gs-green" },
  HEALTHY: { dot: "bg-gs-green", text: "text-gs-green" },
  DUE: { dot: "bg-gs-yellow", text: "text-gs-yellow" },
  UPCOMING: { dot: "bg-gs-blue", text: "text-gs-blue" },
  IN_PROGRESS: { dot: "bg-gs-blue", text: "text-gs-blue" },
  CHECKOUT_PENDING: { dot: "bg-gs-yellow", text: "text-gs-yellow" },
  OPEN: { dot: "bg-gs-text-secondary", text: "text-gs-text-secondary" },
  INVITED: { dot: "bg-gs-text-secondary", text: "text-gs-text-secondary" },
  PERMANENT: { dot: "bg-gs-text-secondary", text: "text-gs-text-secondary" },
  TEMPORARY: { dot: "bg-gs-yellow", text: "text-gs-yellow" },
  OVERDUE: { dot: "bg-gs-red", text: "text-gs-red" },
  UNRECORDED: { dot: "bg-gs-red", text: "text-gs-red" },
  MISSED: { dot: "bg-gs-red", text: "text-gs-red" },
  ABSENT: { dot: "bg-gs-red", text: "text-gs-red" },
  SUSPENDED: { dot: "bg-gs-red", text: "text-gs-red" },
  FLAGGED: { dot: "bg-gs-yellow", text: "text-gs-yellow" },
  INCOMPLETE: { dot: "bg-gs-yellow", text: "text-gs-yellow" },
  INACTIVE: { dot: "bg-gs-text-tertiary", text: "text-gs-text-tertiary" },
  ARCHIVED: { dot: "bg-gs-text-tertiary", text: "text-gs-text-tertiary" },
  CANCELLED: { dot: "bg-gs-text-tertiary", text: "text-gs-text-tertiary" },
  REMOVED: { dot: "bg-gs-text-tertiary", text: "text-gs-text-tertiary" },
  DRAFT: { dot: "bg-gs-text-tertiary", text: "text-gs-text-tertiary" },
};

export function Badge({
  className,
  variant = "default",
  status,
  children,
  ...props
}: BadgeProps) {
  // Status badge: dot + label
  if (variant === "status" && status) {
    const cfg = statusConfig[status.toUpperCase()] || {
      dot: "bg-gs-text-tertiary",
      text: "text-gs-text-tertiary",
    };
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 text-[11px] font-medium",
          cfg.text,
          className,
        )}
        {...props}
      >
        <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", cfg.dot)} />
        {children || status.charAt(0) + status.slice(1).toLowerCase()}
      </span>
    );
  }

  const variants: Record<string, string> = {
    default: "bg-gs-blue-muted text-gs-blue border-gs-blue/20",
    secondary: "bg-gs-elevated text-gs-text-secondary border-gs-border",
    outline: "bg-transparent text-gs-text-secondary border-gs-border",
    success: "bg-gs-green-muted text-gs-green border-gs-green/20",
    warning: "bg-gs-yellow-muted text-gs-yellow border-gs-yellow/20",
    danger: "bg-gs-red-muted text-gs-red border-gs-red/20",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
        variants[variant] || variants.default,
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
