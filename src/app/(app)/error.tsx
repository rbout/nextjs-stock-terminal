"use client";

import { useEffect } from "react";

type AppErrorProps = {
  error: Error & { digest?: string };
  unstable_retry: () => void;
};

export default function AppError({ error, unstable_retry }: AppErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex-1 px-6 py-10 md:px-10">
      <h1 className="font-serif text-3xl font-semibold text-primary">
        This page couldn&apos;t load
      </h1>
      <p className="mt-2 text-secondary">
        Market data may be temporarily unavailable. Wait a moment, then try
        again.
      </p>
      <button
        type="button"
        onClick={() => unstable_retry()}
        className="mt-6 cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-background transition-colors hover:bg-accent/90"
      >
        Try again
      </button>
    </main>
  );
}
