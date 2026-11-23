/**
 * Utility functions for design system components
 */

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Combines class names with tailwind-merge for deduplication
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Creates a unique ID for accessibility attributes
 */
let idCounter = 0;
export function generateId(prefix = 'rg'): string {
  return `${prefix}-${++idCounter}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Focus visible styles for keyboard navigation
 */
export const focusVisible = `
  focus-visible:outline-none
  focus-visible:ring-2
  focus-visible:ring-offset-2
  focus-visible:ring-teal-500
  focus-visible:ring-offset-white
`;

/**
 * Visually hidden but accessible to screen readers
 */
export const srOnly = `
  absolute w-px h-px p-0 -m-px overflow-hidden whitespace-nowrap border-0
  [clip:rect(0,0,0,0)]
`;

/**
 * Skip link styles
 */
export const skipLink = `
  absolute -top-10 left-0 z-[9999] px-4 py-2
  bg-navy-800 text-white font-medium
  transition-transform duration-200 ease-out
  focus:top-0
`;

/**
 * Animation classes (compositor props only)
 */
export const animations = {
  fadeIn: 'animate-in fade-in-0 duration-150 ease-out',
  fadeOut: 'animate-out fade-out-0 duration-150 ease-in',
  slideUp: 'animate-in slide-in-from-bottom-2 duration-200 ease-out',
  slideDown: 'animate-in slide-in-from-top-2 duration-200 ease-out',
  slideLeft: 'animate-in slide-in-from-right-2 duration-200 ease-out',
  slideRight: 'animate-in slide-in-from-left-2 duration-200 ease-out',
  zoomIn: 'animate-in zoom-in-95 duration-150 ease-out',
  zoomOut: 'animate-out zoom-out-95 duration-150 ease-in',
};

/**
 * Status badge colors
 */
export const statusColors = {
  draft: 'bg-[var(--status-draft-bg)] text-[var(--status-draft-text)] border-[var(--status-draft-border)]',
  issued: 'bg-[var(--status-issued-bg)] text-[var(--status-issued-text)] border-[var(--status-issued-border)]',
  paid: 'bg-[var(--status-paid-bg)] text-[var(--status-paid-text)] border-[var(--status-paid-border)]',
} as const;

/**
 * Document kind badge colors
 */
export const documentKindColors = {
  consumable: 'bg-[var(--doc-kind-consumable-bg)] text-[var(--doc-kind-consumable-text)] border-[var(--doc-kind-consumable-border)]',
  automobile_works: 'bg-[var(--doc-kind-automobile-works-bg)] text-[var(--doc-kind-automobile-works-text)] border-[var(--doc-kind-automobile-works-border)]',
} as const;