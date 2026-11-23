"use client";

import * as React from "react";
import { cn } from "./utils";

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  size?: "default" | "sm";
  required?: boolean;
  optional?: boolean;
}

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className, size = "default", required, optional, children, ...props }, ref) => {
    return (
      <label
        ref={ref}
        className={cn(
          "block font-medium",
          size === "default" ? "text-sm text-navy-700" : "text-xs text-navy-600 uppercase tracking-wider",
          className
        )}
        {...props}
      >
        {children}
        {required && <span className="text-error-main ml-1" aria-hidden="true">*</span>}
        {optional && <span className="text-navy-400 ml-1.5 font-normal">(optional)</span>}
      </label>
    );
  }
);

Label.displayName = "Label";

/**
 * Visually hidden label for accessibility
 */
export const VisuallyHiddenLabel = ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>> ) => (
  <label className="sr-only" {...props}>{children}</label>
);