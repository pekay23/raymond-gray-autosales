"use client";

import { ErrorBoundary } from "@/components/ui/ErrorBoundary";

export function AppErrorBoundary({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary fallback={
      <div className="min-h-[400px] flex items-center justify-center p-8" role="alert" aria-live="assertive">
        <div className="text-center max-w-md">
          <div className="mx-auto mb-4 p-4 bg-[var(--color-semantic-error-bg)] rounded-full size-16 flex items-center justify-center" aria-hidden="true">
            <svg className="size-8 text-[var(--color-semantic-error-main)]" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-navy-800 mb-2">Something went wrong</h2>
          <p className="text-navy-500 mb-6">
            We caught an unexpected error. Your work has been preserved in the browser.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-navy-800 text-white font-semibold rounded-lg hover:bg-navy-700 active:bg-navy-900 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2"
          >
            Reload Page
          </button>
        </div>
      </div>
    }>
      {children}
    </ErrorBoundary>
  );
}