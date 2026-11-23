"use client";

import * as React from "react";
import { cn, focusVisible } from "./utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "default" | "sm" | "lg";
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  fullWidth?: boolean;
}

const buttonVariants = {
  primary: "bg-[var(--component-button-primary-bg)] text-[var(--component-button-primary-text)] hover:bg-[var(--component-button-primary-bg-hover)] active:bg-[var(--component-button-primary-bg-active)] disabled:bg-[var(--component-button-primary-bg-disabled)] disabled:text-[var(--component-button-primary-text)]/50 border-none",
  secondary: "bg-[var(--component-button-secondary-bg)] text-[var(--component-button-secondary-text)] border border-[var(--component-button-secondary-border)] hover:bg-[var(--component-button-secondary-bg-hover)] hover:border-[var(--component-button-secondary-border-hover)] hover:text-[var(--component-button-secondary-text-hover)] active:bg-[var(--component-button-secondary-bg-active)] disabled:bg-[var(--component-button-secondary-bg-disabled)] disabled:border-[var(--component-button-secondary-border)] disabled:text-[var(--component-button-secondary-text-disabled)]",
  ghost: "bg-[var(--component-button-ghost-bg)] text-[var(--component-button-ghost-text)] border-none hover:bg-[var(--component-button-ghost-bg-hover)] active:bg-[var(--component-button-ghost-bg-active)] disabled:opacity-50",
  danger: "bg-[var(--component-button-danger-bg)] text-[var(--component-button-danger-text)] hover:bg-[var(--component-button-danger-bg-hover)] active:bg-[var(--component-button-danger-bg-active)] border-none disabled:opacity-50",
};

const buttonSizes = {
  sm: "h-[var(--component-button-height-sm)] px-[var(--component-button-padding-x-sm)] text-[var(--component-button-font-size-sm)] gap-1.5",
  default: "h-[var(--component-button-height)] px-[var(--component-button-padding-x)] text-[var(--component-button-font-size)] gap-2",
  lg: "h-12 px-6 text-base gap-2",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "default",
      loading = false,
      icon,
      iconPosition = "left",
      fullWidth = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type="button"
        disabled={isDisabled}
        aria-busy={loading}
        aria-disabled={isDisabled}
        className={cn(
          "inline-flex items-center justify-center font-[var(--component-button-font-weight)] rounded-[var(--component-button-radius)]",
          "transition-[color,background-color,border-color,opacity,transform] duration-150 ease-out",
          "active:scale-[0.98]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          focusVisible,
          buttonVariants[variant],
          buttonSizes[size],
          fullWidth && "w-full",
          className
        )}
        {...props}
      >
        {loading ? (
          <>
            <svg
              className="animate-spin h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Loading...</span>
          </>
        ) : (
          <>
            {icon && iconPosition === "left" && <span aria-hidden="true">{icon}</span>}
            {children}
            {icon && iconPosition === "right" && <span aria-hidden="true">{icon}</span>}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = "Button";

/**
 * Icon-only button with accessible label
 */
export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  "aria-label": string;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "default" | "sm" | "lg";
  children: React.ReactNode;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, "aria-label": ariaLabel, variant = "ghost", size = "default", children, ...props }, ref) => {
    return (
      <Button
        ref={ref}
        variant={variant}
        size={size}
        className={cn("p-0 size-[var(--component-button-height)]", size === "sm" && "size-[var(--component-button-height-sm)]", className)}
        aria-label={ariaLabel}
        {...props}
      >
        <span className="flex items-center justify-center" aria-hidden="true">
          {children}
        </span>
      </Button>
    );
  }
);

IconButton.displayName = "IconButton";