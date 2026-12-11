import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";

export const metadata: Metadata = { title: "Політика конфіденційності — Gym Booking" };

const CONTACT_EMAIL = "nastyagurska@gmail.com";

export default function PrivacyPage() {
  return (
    <LegalPage title="Політика конфіденційності" updated="11 грудня 2026">
      <p>
        Gym Booking — демонстраційний проєкт (портфоліо) для запису на тренування до персональних тренерів. Ця
        сторінка пояснює, які дані ми збираємо, навіщо і як ними розпоряджаємося.
      </p>

      <section>
        <h2>Які дані ми збираємо</h2>
        <ul>
          <li>Ім’я та email — під час реєстрації або входу через Google.</li>
          <li>Фото профілю — якщо ви завантажили його самі або увійшли через Google.</li>
          <li>Телефон — лише якщо ви вказали його в профілі.</li>
          <li>Записи на тренування, пакети тренувань і нотатки тренера про клієнта.</li>
        </ul>
      </section>

      <section>
        <h2>Вхід через Google</h2>
        <p>
          Якщо ви входите через Google, ми отримуємо лише ваше ім’я, email і фото профілю. Ми не маємо доступу до
          вашої пошти, контактів, файлів чи інших даних Google-акаунта.
        </p>
      </section>

      <section>
        <h2>Навіщо ці дані</h2>
        <ul>
          <li>Щоб ви могли увійти й користуватися сервісом.</li>
          <li>Щоб тренер бачив своїх клієнтів, розклад і пакети, а клієнт — свої тренування.</li>
        </ul>
        <p className="mt-2">Ми не продаємо дані й не передаємо їх третім особам для реклами.</p>
      </section>

      <section>
        <h2>Де зберігаються дані</h2>
        <p>
          Дані зберігаються в базі PostgreSQL (Neon) і сховищі файлів Vercel Blob у дата-центрі у Франкфурті (ЄС).
          Сайт працює на Vercel.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          Ми використовуємо лише одну необхідну cookie — для сесії, щоб ви лишалися в акаунті. Рекламних і
          аналітичних cookies немає.
        </p>
      </section>

      <section>
        <h2>Видалення даних</h2>
        <p>
          Щоб видалити акаунт і всі пов’язані дані, напишіть на{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-emerald-600 hover:underline">
            {CONTACT_EMAIL}
          </a>
          . Ви також можете відкликати доступ Gym Booking у налаштуваннях свого Google-акаунта.
        </p>
      </section>
    </LegalPage>
  );
}
