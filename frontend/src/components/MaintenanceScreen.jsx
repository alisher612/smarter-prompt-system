
"use client";

import { useState } from "react";

export default function MaintenanceScreen({
  message,
  onRetry,
}) {
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    setIsRetrying(true);

    try {
      await onRetry();
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12">
      <div className="w-full max-w-lg text-center">
        <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-3xl border border-primary/20 bg-primary/10">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="44"
            height="44"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary"
          >
            <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.1-3.1a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z" />
          </svg>
        </div>

        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.25em] text-primary">
          Smarter Prompt System
        </p>

        <h1 className="mb-4 text-3xl font-bold tracking-tight sm:text-4xl">
          We'll be back shortly.
        </h1>

        <p className="mx-auto mb-8 max-w-md text-sm leading-7 text-secondary">
          Smarter Prompt System is temporarily unavailable while
          we perform maintenance and improvements.
        </p>

        <div className="mb-8 rounded-2xl border border-border bg-surface p-5">
          <div className="mb-2 flex items-center justify-center gap-2 text-sm font-medium text-foreground">
            <span className="h-2 w-2 animate-pulse rounded-full bg-warning" />
            Maintenance in progress
          </div>

          <p className="text-sm leading-6 text-muted">
            {message ||
              "Our team is working to restore the platform. Please try again shortly."}
          </p>
        </div>

        <button
          type="button"
          onClick={handleRetry}
          disabled={isRetrying}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isRetrying ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Checking availability...
            </>
          ) : (
            "Try again"
          )}
        </button>

        <p className="mt-6 text-xs text-muted">
          Thank you for your patience.
        </p>
      </div>
    </main>
  );
}
