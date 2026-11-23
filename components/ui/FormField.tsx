"use client";

import * as React from "react";
import { cn } from "./utils";
import { Label } from "./Label";
import { Input } from "./Input";
import { Textarea } from "./Input";
import { Select, SelectOption } from "./Select";

export interface FormFieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  children: React.ReactNode;
  className?: string;
  htmlFor?: string;
}

export function FormField({
  label,
  hint,
  error,
  required,
  optional,
  children,
  className,
  htmlFor,
}: FormFieldProps) {
  const fieldId = React.useId();
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  const labelId = label ? `${fieldId}-label` : undefined;
  const inputId = htmlFor || fieldId;

  return (
    <div className={cn("w-full", className)}>
      {(label || required || optional) && (
        <Label
          id={labelId}
          htmlFor={inputId}
          required={required}
          optional={optional}
          className="mb-1.5"
        >
          {label}
        </Label>
      )}
      {React.isValidElement(children)
        ? React.cloneElement(children as React.ReactElement<Record<string, unknown>>, {
            id: inputId,
            "aria-describedby": describedBy,
            "aria-invalid": error ? "true" : "false",
            "aria-required": required,
          })
        : children}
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

/**
 * InputField - combines FormField + Input
 */
export interface InputFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "children"> {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
}

export function InputField({
  label,
  hint,
  error,
  required,
  optional,
  iconLeft,
  iconRight,
  fullWidth = true,
  className,
  id,
  ...props
}: InputFieldProps) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} optional={optional}>
      <Input
        id={id}
        iconLeft={iconLeft}
        iconRight={iconRight}
        fullWidth={fullWidth}
        className={className}
        {...props}
      />
    </FormField>
  );
}

/**
 * TextareaField - combines FormField + Textarea
 */
export interface TextareaFieldProps extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "children"> {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  fullWidth?: boolean;
  minRows?: number;
  maxRows?: number;
}

export function TextareaField({
  label,
  hint,
  error,
  required,
  optional,
  fullWidth = true,
  minRows = 3,
  maxRows,
  className,
  id,
  ...props
}: TextareaFieldProps) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} optional={optional}>
      <Textarea
        id={id}
        fullWidth={fullWidth}
        minRows={minRows}
        maxRows={maxRows}
        className={className}
        {...props}
      />
    </FormField>
  );
}

/**
 * SelectField - combines FormField + Select
 */
export interface SelectFieldProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  options: SelectOption[];
  placeholder?: string;
  fullWidth?: boolean;
}

export function SelectField({
  label,
  hint,
  error,
  required,
  optional,
  options,
  placeholder,
  fullWidth = true,
  className,
  id,
  ...props
}: SelectFieldProps) {
  return (
    <FormField label={label} hint={hint} error={error} required={required} optional={optional}>
      <Select
        id={id}
        options={options}
        placeholder={placeholder}
        fullWidth={fullWidth}
        className={className}
        {...props}
      />
    </FormField>
  );
}