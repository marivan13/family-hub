"use client";

import { useState, useTransition } from "react";
import { devLogin } from "./dev-login";

export function DevLoginButton({ email }: { email: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="mt-6 space-y-2 border-t border-dashed border-zinc-200 pt-6 dark:border-zinc-700">
      <p className="text-xs font-medium uppercase tracking-wide text-amber-700 dark:text-amber-400">
        Local testing only
      </p>
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await devLogin();
            if (result?.error) setError(result.error);
          });
        }}
        className="w-full rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-60 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100 dark:hover:bg-amber-900"
      >
        {isPending ? "Signing in…" : `Quick login as ${email}`}
      </button>
      {error && (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
