"use client";

import * as React from "react";
import { cn } from "./utils";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
  placeholder?: string;
  fullWidth?: boolean;
  iconRight?: React.ReactNode;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      className,
      label,
      hint,
      error,
      options,
      placeholder,
      fullWidth = true,
      id: providedId,
      required,
      disabled,
      "aria-describedby": ariaDescribedBy,
      iconRight,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const id = providedId || generatedId;
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId, ariaDescribedBy].filter(Boolean).join(" ") || undefined;

    const selectId = `select-${id}`;

    return (
      <div className={cn("w-full", fullWidth && "w-full")}>
        {label && (
          <label
            htmlFor={selectId}
            className="block text-sm font-medium text-navy-700 mb-1.5"
          >
            {label}
            {required && <span className="text-error-main ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            required={required}
            disabled={disabled}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={describedBy}
            aria-required={required}
            className={cn(
              "w-full appearance-none",
              "bg-[var(--component-input-bg-color)]",
              "text-[var(--color-text-primary)]",
              "text-[var(--component-input-font-size)]",
              "rounded-[var(--component-input-radius)]",
              "border border-[var(--component-input-border-color)]",
              "h-[var(--component-input-height)]",
              "px-[var(--component-input-padding-x)] py-[var(--component-input-padding-y)]",
              "pr-[var(--component-select-padding-right)]",
              "transition-[border-color,box-shadow,background-color] duration-150 ease-out",
              "hover:border-[var(--component-input-border-color-hover)]",
              "focus:outline-none focus:border-[var(--component-input-border-color-focus)] focus:ring-2 focus:ring-[var(--color-focus-ring)] focus:ring-offset-[var(--color-focus-offset)] focus:ring-offset-white",
              "disabled:bg-[var(--component-input-bg-color-disabled)] disabled:cursor-not-allowed disabled:opacity-50",
              error && "border-[var(--component-input-border-color-error)] focus:border-[var(--component-input-border-color-error)] focus:ring-[var(--color-semantic-error-main)]",
              iconRight && "pr-10",
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>
          {/* Custom chevron */}
          <div
            className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none"
            aria-hidden="true"
          >
            <svg
              className={cn(
                "size-[var(--component-select-chevron-size)] text-[var(--component-select-chevron-color)]",
                "transition-transform duration-150 ease-out",
                disabled && "opacity-50"
              )}
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
            </svg>
          </div>
          {iconRight && (
            <div
              className="absolute inset-y-0 right-8 flex items-center pr-3 pointer-events-none text-navy-400"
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

Select.displayName = "Select";

/**
 * Multi-select variant
 */
export interface MultiSelectProps extends Omit<SelectProps, "multiple" | "onChange"> {
  multiple: true;
  value?: string[];
  onChange?: (values: string[]) => void;
}

export const MultiSelect = React.forwardRef<HTMLSelectElement, MultiSelectProps>(
  /* eslint-disable-next-line @typescript-eslint/no-unused-vars */
  ({ className, label, hint, error, options, placeholder, fullWidth = true, id: providedId, required, disabled, value, onChange, "aria-describedby": ariaDescribedBy, ...props }, ref) => {
    const generatedId = React.useId();
    const id = providedId || generatedId;
    const hintId = hint ? `${id}-hint` : undefined;
    const errorId = error ? `${id}-error` : undefined;
    const describedBy = [hintId, errorId, ariaDescribedBy].filter(Boolean).join(" ") || undefined;
    const selectId = `multiselect-${id}`;
    const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const selectedOptions = Array.from(e.target.selectedOptions).map(opt => opt.value);
      onChange?.(selectedOptions);
    };
    return (
      <div className={cn("w-full", fullWidth && "w-full")}>
        {label && (
          <label htmlFor={selectId} className="block text-sm font-medium text-navy-700 mb-1.5">
            {label}
            {required && <span className="text-error-main ml-1" aria-hidden="true">*</span>}
          </label>
        )}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            required={required}
            disabled={disabled}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={describedBy}
            aria-required={required}
            value={value}
            onChange={handleChange}
            className={cn(
              "w-full appearance-none",
              "bg-[var(--component-input-bg-color)]",
              "text-[var(--color-text-primary)]",
              "text-[var(--component-input-font-size)]",
              "rounded-[var(--component-input-radius)]",
              "border border-[var(--component-input-border-color)]",
              "min-h-[var(--component-input-height)]",
              "px-[var(--component-input-padding-x)] py-[var(--component-input-padding-y)]",
              "pr-[var(--component-select-padding-right)]",
              "transition-[border-color,box-shadow,background-color] duration-150 ease-out",
              "hover:border-[var(--component-input-border-color-hover)]",
              "focus:outline-none focus:border-[var(--component-input-border-color-focus)] focus:ring-2 focus:ring-[var(--color-focus-ring)] focus:ring-offset-[var(--color-focus-offset)] focus:ring-offset-white",
              "disabled:bg-[var(--component-input-bg-color-disabled)] disabled:cursor-not-allowed disabled:opacity-50",
              error && "border-[var(--component-input-border-color-error)] focus:border-[var(--component-input-border-color-error)] focus:ring-[var(--color-semantic-error-main)]",
              className
            )}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value} disabled={option.disabled}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none" aria-hidden="true">
            <svg className="size-[var(--component-select-chevron-size)] text-[var(--component-select-chevron-color)]" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
            </svg>
          </div>
        </div>
        {hint && !error && <p id={hintId} className="mt-1.5 text-sm text-navy-500" role="tooltip">{hint}</p>}
        {error && <p id={errorId} className="mt-1.5 text-sm text-error-main flex items-center gap-1" role="alert" aria-live="polite"><svg className="size-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>{error}</p>}
      </div>
    );
  }
);

MultiSelect.displayName = "MultiSelect";
