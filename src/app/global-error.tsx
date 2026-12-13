"use client";

import { ErrorState } from "@/components/ErrorState";
import "./globals.css";

// Останній рубіж: помилка в кореневому layout (наприклад, у шапці).
// Замінює весь документ, тому має власні <html> і <body> і сам підключає стилі.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="uk">
      <body className="min-h-full antialiased">
        <title>Помилка — Gym Booking</title>
        <ErrorState error={error} retry={retry} />
      </body>
    </html>
  );
}
