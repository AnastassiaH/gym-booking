import type { SelectHTMLAttributes } from "react";

// <select> у стилі інших полів: системну стрілку прибираємо (appearance-none),
// а свою ставимо з відступом від краю
type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  wrapperClassName?: string; // ширина обгортки, наприклад "w-28"
};

export function Select({ className = "", wrapperClassName = "", children, ...props }: SelectProps) {
  return (
    <div className={`relative ${wrapperClassName}`}>
      <select
        {...props}
        className={`w-full appearance-none rounded-lg border border-zinc-300 bg-transparent py-2 pr-10 pl-3 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:[&>option]:bg-zinc-900 ${className}`}
      >
        {children}
      </select>
      <svg
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-zinc-500"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}
