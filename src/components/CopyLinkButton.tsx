"use client";

import { useEffect, useState } from "react";

type Status = "idle" | "copied" | "error";

// Кнопка-іконка: копіює посилання в буфер обміну і на 2 секунди показує "Скопійовано"
export function CopyLinkButton({ url }: { url: string }) {
  const [status, setStatus] = useState<Status>("idle");

  // Повертаємо іконку назад через 2 с (і прибираємо таймер, якщо компонент зник)
  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      // Clipboard API працює лише на https або localhost
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={copy}
        aria-label="Скопіювати посилання"
        title="Скопіювати посилання"
        className="rounded-lg p-1.5 transition hover:bg-emerald-100 dark:hover:bg-emerald-900"
      >
        {status === "copied" ? <CheckIcon /> : <CopyIcon />}
      </button>
      {/* aria-live: скрінрідер повідомить результат копіювання */}
      <span aria-live="polite" className="text-xs">
        {status === "copied" && "Скопійовано"}
        {status === "error" && "Не вдалося скопіювати"}
      </span>
    </span>
  );
}

function CopyIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
