import Link from "next/link";
import { DemoButton } from "../DemoButton";
import { LogoMark } from "../LogoMark";
import { WeekPreview } from "./WeekPreview";

const FEATURES = [
  {
    title: "Посилання на запис",
    text: "Клієнт відкриває вашу сторінку, бачить лише вільний час і записується сам. Два записи на один час неможливі.",
  },
  {
    title: "Графік під ваш ритм",
    text: "Робочі години з перервами, відпустки, різна тривалість тренувань для різних клієнтів.",
  },
  {
    title: "Пакети й оплати",
    text: "Абонементи на кілька тренувань: скільки використано, хто оплатив, хто чекає підтвердження.",
  },
  {
    title: "Клієнти без застосунків",
    text: "Додайте клієнта без акаунта й записуйте його на тренування самі.",
  },
];

const STEPS = [
  { title: "Налаштуйте графік", text: "Робочі дні, години, перерви й тривалість тренування." },
  { title: "Надішліть посилання", text: "Одне посилання на вашу сторінку — у месенджер чи в Instagram." },
  { title: "Клієнти записуються", text: "Ви бачите розклад, отримуєте записи й ведете пакети." },
];

const primaryButton =
  "rounded-lg bg-emerald-600 px-5 py-3 text-center font-medium text-white transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600";
const secondaryButton =
  "rounded-lg border border-zinc-300 px-5 py-3 text-center font-medium transition hover:border-emerald-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 dark:border-zinc-700";

// Головна для гостя: що це, для кого, і як почати
export function GuestLanding() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6">
      <section className="grid items-center gap-12 py-14 lg:grid-cols-[1.05fr_1fr] lg:py-20">
        <div>
          <LogoMark size={52} className="mb-6" />
          <h1 className="font-display text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">
            Розклад, у який клієнти записуються самі
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-300">
            Gym Booking — сервіс для персональних тренерів. Вільні слоти, записи, клієнти й пакети тренувань в одному
            місці, без переписок у месенджерах.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className={primaryButton}>
              Створити кабінет тренера
            </Link>
            <DemoButton className={secondaryButton} />
          </div>
          <p className="mt-3 text-sm text-zinc-500">
            Демо відкривається без реєстрації: кабінет тренера з клієнтами, записами й пакетами.
          </p>
          <p className="mt-5 text-sm text-zinc-500">
            Уже маєте акаунт?{" "}
            <Link href="/login" className="font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400">
              Увійти
            </Link>
          </p>
          <p className="mt-1 text-sm text-zinc-500">
            Шукаєте тренера?{" "}
            <Link href="/find" className="font-medium text-emerald-700 underline-offset-4 hover:underline dark:text-emerald-400">
              Відкрити каталог
            </Link>
          </p>
        </div>
        <WeekPreview />
      </section>

      <section aria-labelledby="features" className="border-t border-zinc-200 py-14 dark:border-zinc-800">
        <h2 id="features" className="font-display text-2xl font-bold">
          Що вміє Gym Booking
        </h2>
        <dl className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="border-l-2 border-emerald-500 pl-4">
              <dt className="font-semibold">{f.title}</dt>
              <dd className="mt-1 leading-relaxed text-zinc-600 dark:text-zinc-400">{f.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="how" className="border-t border-zinc-200 py-14 dark:border-zinc-800">
        <h2 id="how" className="font-display text-2xl font-bold">
          Як почати
        </h2>
        {/* Справжня послідовність кроків — тому нумерований список */}
        <ol className="mt-8 grid gap-8 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              <span className="font-display text-3xl font-bold text-emerald-600">{i + 1}</span>
              <p className="mt-2 font-semibold">{step.title}</p>
              <p className="mt-1 leading-relaxed text-zinc-600 dark:text-zinc-400">{step.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-12 flex flex-col gap-3 sm:flex-row">
          <Link href="/register" className={primaryButton}>
            Створити кабінет тренера
          </Link>
        </div>
      </section>
    </div>
  );
}
