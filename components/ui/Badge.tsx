"use client";

import * as React from "react";
import { cn } from "./utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "success" | "warning" | "error" | "info" | "status" | "docKind";
  status?: "draft" | "issued" | "paid";
  docKind?: "consumable" | "automobile_works";
  size?: "default" | "sm";
  dot?: boolean;
}

const badgeBase = `
  inline-flex items-center gap-1
  font-[var(--component-badge-font-weight)]
  rounded-[var(--component-badge-radius)]
  px-[var(--component-badge-padding-x)]
  py-[var(--component-badge-padding-y)]
  text-[var(--component-badge-font-size)]
  uppercase tracking-[var(--component-badge-letter-spacing)]
  border
`;

const badgeVariants = {
  default: "bg-navy-50 text-navy-700 border-navy-200",
  success: "bg-[var(--color-semantic-success-bg)] text-[var(--color-semantic-success-main)] border-[var(--color-semantic-success-border)]",
  warning: "bg-[var(--color-semantic-warning-bg)] text-[var(--color-semantic-warning-main)] border-[var(--color-semantic-warning-border)]",
  error: "bg-[var(--color-semantic-error-bg)] text-[var(--color-semantic-error-main)] border-[var(--color-semantic-error-border)]",
  info: "bg-[var(--color-semantic-info-bg)] text-[var(--color-semantic-info-main)] border-[var(--color-semantic-info-border)]",
};

const statusVariants = {
  draft: "bg-[var(--status-draft-bg)] text-[var(--status-draft-text)] border-[var(--status-draft-border)]",
  issued: "bg-[var(--status-issued-bg)] text-[var(--status-issued-text)] border-[var(--status-issued-border)]",
  paid: "bg-[var(--status-paid-bg)] text-[var(--status-paid-text)] border-[var(--status-paid-border)]",
};

const docKindVariants = {
  consumable: "bg-[var(--doc-kind-consumable-bg)] text-[var(--doc-kind-consumable-text)] border-[var(--doc-kind-consumable-border)]",
  automobile_works: "bg-[var(--doc-kind-automobile-works-bg)] text-[var(--doc-kind-automobile-works-text)] border-[var(--doc-kind-automobile-works-border)]",
};

const badgeSizes = {
  default: "",
  sm: "px-2 py-0.5 text-[10px]",
};

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", status, docKind, size = "default", dot = false, children, ...props }, ref) => {
    let variantClass = badgeVariants[variant as keyof typeof badgeVariants] ?? "";
    
    if (status) variantClass = statusVariants[status as keyof typeof statusVariants] ?? variantClass;
    if (docKind) variantClass = docKindVariants[docKind as keyof typeof docKindVariants];

    return (
      <span
        ref={ref}
        className={cn(badgeBase, variantClass, badgeSizes[size], className)}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              "size-1.5 rounded-full flex-shrink-0",
              status === "draft" && "bg-[var(--status-draft-dot)]",
              status === "issued" && "bg-[var(--status-issued-dot)]",
              status === "paid" && "bg-[var(--status-paid-dot)]",
              variant === "success" && "bg-[var(--color-semantic-success-main)]",
              variant === "warning" && "bg-[var(--color-semantic-warning-main)]",
              variant === "error" && "bg-[var(--color-semantic-error-main)]",
              variant === "info" && "bg-[var(--color-semantic-info-main)]",
              variant === "default" && "bg-navy-500",
            )}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";