"use client";

import * as React from "react";
import { cn } from "./utils";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "bordered" | "elevated";
  padding?: "none" | "sm" | "default" | "lg";
  hover?: boolean;
}

const cardVariants = {
  default: "bg-[var(--component-card-bg)] border border-[var(--component-card-border)]",
  bordered: "bg-[var(--component-card-bg)] border-2 border-[var(--component-card-border)]",
  elevated: "bg-[var(--component-card-bg)] border border-[var(--component-card-border)] shadow-[var(--component-card-shadow)]",
};

const cardPadding = {
  none: "",
  sm: "p-3",
  default: "p-[var(--component-card-padding)]",
  lg: "p-6",
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = "default", padding = "default", hover = false, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "rounded-[var(--component-card-radius)]",
          cardVariants[variant],
          cardPadding[padding],
          hover && "transition-[box-shadow,border-color,transform] duration-200 ease-out hover:shadow-[var(--component-card-shadow-hover)] hover:border-[var(--component-card-border-hover)] hover:-translate-y-0.5",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = "Card";

/**
 * Card sub-components
 */
export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("mb-4", className)} {...props} />
  )
);
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  ({ className, ...props }, ref) => (
    <h3 ref={ref} className={cn("text-lg font-semibold text-navy-800", className)} {...props} />
  )
);
CardTitle.displayName = "CardTitle";

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn("mt-1 text-sm text-navy-500", className)} {...props} />
  )
);
CardDescription.displayName = "CardDescription";

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("", className)} {...props} />
  )
);
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn("mt-4 pt-4 border-t border-[var(--component-card-border)] flex items-center gap-3", className)} {...props} />
  )
);
CardFooter.displayName = "CardFooter";