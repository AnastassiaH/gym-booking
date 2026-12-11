import type { SettingsState } from "@/lib/actions/trainer-settings";

// Результат серверної дії під формою; aria-live — щоб скрінрідер його прочитав
export function FormMessage({ state }: { state: SettingsState }) {
  return (
    <p aria-live="polite" className={`text-sm ${state.status === "error" ? "text-red-600" : "text-emerald-600"}`}>
      {state.status !== "idle" && state.message}
    </p>
  );
}
