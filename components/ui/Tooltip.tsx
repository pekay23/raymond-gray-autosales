"use client";

import * as React from "react";
import { cn } from "./utils";

export interface TooltipProps {
  content: React.ReactNode;
  children: React.ReactElement;
  side?: "top" | "bottom" | "left" | "right";
  align?: "start" | "center" | "end";
  delay?: number;
  disabled?: boolean;
}

export function Tooltip({
  content,
  children,
  side = "top",
  align = "center",
  delay = 200,
  disabled = false,
}: TooltipProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const timeoutRef = React.useRef<NodeJS.Timeout>(undefined);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const arrowRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLElement>(null);
  const tooltipId = React.useId();

  // Only allow one child element
  const child = React.Children.only(children);

  const showTooltip = React.useCallback(() => {
    if (disabled) return;
    timeoutRef.current = setTimeout(() => {
      setIsOpen(true);
    }, delay);
  }, [delay, disabled]);

  const hideTooltip = React.useCallback(() => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(false);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" || e.key === "Tab") {
      hideTooltip();
    }
  };

  const clone = React.cloneElement(child as React.ReactElement<Record<string, unknown>>, {
    ref: triggerRef,
    onMouseEnter: showTooltip,
    onMouseLeave: hideTooltip,
    onFocus: showTooltip,
    onBlur: hideTooltip,
    onKeyDown: handleKeyDown,
    "aria-describedby": isOpen ? tooltipId : undefined,
  });

  if (!isOpen || disabled) {
    return clone;
  }

  // Position calculation
  const sideMap = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2",
  };

  const alignMap = {
    start: side === "top" || side === "bottom" ? "left-0" : "top-0",
    center: side === "top" || side === "bottom" ? "left-1/2 -translate-x-1/2" : "top-1/2 -translate-y-1/2",
    end: side === "top" || side === "bottom" ? "right-0" : "bottom-0",
  };

  const arrowPositions = {
    top: "bottom-[-4px] left-1/2 -translate-x-1/2 border-t-[var(--component-tooltip-bg)]",
    bottom: "top-[-4px] left-1/2 -translate-x-1/2 border-b-[var(--component-tooltip-bg)]",
    left: "right-[-4px] top-1/2 -translate-y-1/2 border-l-[var(--component-tooltip-bg)]",
    right: "left-[-4px] top-1/2 -translate-y-1/2 border-r-[var(--component-tooltip-bg)]",
  };

  return (
    <>
      {clone}
      <div
        ref={contentRef}
        id={tooltipId}
        role="tooltip"
        className={cn(
          "fixed z-[var(--z-tooltip)]",
          "max-w-[var(--component-tooltip-max-width)]",
          "px-[var(--component-tooltip-padding-x)] py-[var(--component-tooltip-padding-y)]",
          "bg-[var(--component-tooltip-bg)] text-[var(--component-tooltip-text)]",
          "rounded-[var(--component-tooltip-radius)]",
          "text-[var(--component-tooltip-font-size)]",
          "shadow-lg",
          "animate-in fade-in-0 zoom-in-95 duration-100 ease-out",
          sideMap[side],
          alignMap[align],
        )}
        style={{ maxWidth: "var(--component-tooltip-max-width)" }}
      >
        {content}
        <div
          ref={arrowRef}
          className={cn(
            "absolute size-0 border-4 border-transparent",
            arrowPositions[side],
          )}
          aria-hidden="true"
        />
      </div>
    </>
  );
}

/**
 * Tooltip trigger wrapper for compound components
 */
export function TooltipTrigger({ children, ...props }: { children: React.ReactNode }) {
  return <span {...props}>{children}</span>;
}

/**
 * Tooltip content wrapper
 */
export function TooltipContent({ children, ...props }: { children: React.ReactNode }) {
  return <span {...props}>{children}</span>;
}