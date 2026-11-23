"use client";

import * as React from "react";
import { cn } from "./utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      label,
      hint,
      error,
      iconLeft,
      iconRight,
      fullWidth = true,
      id: providedId,
      required,
      disabled,
      readOnly,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const id = providedId || generatedId;
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId, ariaDescribedBy].filter(Boolean).join(" ") || undefined;

    const inputId = `input-${id}`;

    return (
      <div className={cn("w-full", fullWidth && "w-full")}>
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-navy-700 mb-1.5"
          >
            {label}
            {required && <span className="text-error-main ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          {iconLeft && (
            <div
              className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-navy-400"
              aria-hidden="true"
            >
              {iconLeft}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={describedBy}
            aria-required={required}
            className={cn(
              "w-full appearance-none",
              "bg-[var(--component-input-bg-color)]",
              "text-[var(--color-text-primary)]",
              "placeholder-[var(--component-input-placeholder-color)]",
              "text-[var(--component-input-font-size)]",
              "rounded-[var(--component-input-radius)]",
              "border border-[var(--component-input-border-color)]",
              "h-[var(--component-input-height)]",
              "px-[var(--component-input-padding-x)] py-[var(--component-input-padding-y)]",
              "transition-[border-color,box-shadow,background-color] duration-150 ease-out",
              "hover:border-[var(--component-input-border-color-hover)]",
              "focus:outline-none focus:border-[var(--component-input-border-color-focus)] focus:ring-2 focus:ring-[var(--color-focus-ring)] focus:ring-offset-[var(--color-focus-offset)] focus:ring-offset-white",
              "disabled:bg-[var(--component-input-bg-color-disabled)] disabled:cursor-not-allowed disabled:opacity-50",
              "readOnly:bg-[var(--component-input-bg-color-disabled)]",
              error && "border-[var(--component-input-border-color-error)] focus:border-[var(--component-input-border-color-error)] focus:ring-[var(--color-semantic-error-main)]",
              iconLeft && "pl-10",
              iconRight && "pr-10",
              className
            )}
            {...props}
          />
          {iconRight && (
            <div
              className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-navy-400"
              aria-hidden="true"
            >
              {iconRight}
            </div>
          )}
        </div>
        {hint && !error && (
          <p id={hintId} className="mt-1.5 text-sm text-navy-500" role="tooltip">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} className="mt-1.5 text-sm text-error-main flex items-center gap-1" role="alert" aria-live="polite">
            <svg className="size-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";

/**
 * Textarea component with same API as Input
 */
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  fullWidth?: boolean;
  minRows?: number;
  maxRows?: number;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      label,
      hint,
      error,
      fullWidth = true,
      id: providedId,
      required,
      disabled,
      readOnly,
      minRows = 3,
      maxRows,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const id = providedId || generatedId;
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId, ariaDescribedBy].filter(Boolean).join(" ") || undefined;

    const textareaId = `textarea-${id}`;

    return (
      <div className={cn("w-full", fullWidth && "w-full")}>
        {label && (
          <label
            htmlFor={textareaId}
            className="block text-sm font-medium text-navy-700 mb-1.5"
          >
            {label}
            {required && <span className="text-error-main ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          <textarea
            ref={ref}
            id={textareaId}
            required={required}
            disabled={disabled}
            readOnly={readOnly}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={describedBy}
            aria-required={required}
            rows={minRows}
            className={cn(
              "w-full appearance-none resize-y",
              "bg-[var(--component-input-bg-color)]",
              "text-[var(--color-text-primary)]",
              "placeholder-[var(--component-input-placeholder-color)]",
              "text-[var(--component-input-font-size)]",
              "rounded-[var(--component-input-radius)]",
              "border border-[var(--component-input-border-color)]",
              "px-[var(--component-input-padding-x)] py-[var(--component-input-padding-y)]",
              "min-h-[var(--component-input-height)]",
              "transition-[border-color,box-shadow,background-color] duration-150 ease-out",
              "hover:border-[var(--component-input-border-color-hover)]",
              "focus:outline-none focus:border-[var(--component-input-border-color-focus)] focus:ring-2 focus:ring-[var(--color-focus-ring)] focus:ring-offset-[var(--color-focus-offset)] focus:ring-offset-white",
              "disabled:bg-[var(--component-input-bg-color-disabled)] disabled:cursor-not-allowed disabled:opacity-50",
              "readOnly:bg-[var(--component-input-bg-color-disabled)]",
              error && "border-[var(--component-input-border-color-error)] focus:border-[var(--component-input-border-color-error)] focus:ring-[var(--color-semantic-error-main)]",
              maxRows && "max-h-[calc(var(--component-input-height)*" + maxRows + ")]",
              className
            )}
            style={maxRows ? { maxHeight: `calc(var(--component-input-height) * ${maxRows})` } : undefined}
            {...props}
          />
        </div>
        {hint && !error && (
          <p id={hintId} className="mt-1.5 text-sm text-navy-500" role="tooltip">
            {hint}
          </p>
        )}
        {error && (
          <p id={errorId} className="mt-1.5 text-sm text-error-main flex items-center gap-1" role="alert" aria-live="polite">
            <svg className="size-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            {error}
          </p>
        )}
      </div>
    );
  }
);

Textarea.displayName = "Textarea";