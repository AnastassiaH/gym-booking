// Фільтри списку користувачів в адмін-панелі. Окремий модуль без "use client" і без бази:
// його імпортують і серверна сторінка (перевірка ?role=), і клієнтська форма.
// (Звичайні значення з "use client"-файлу на сервері стають лише посиланнями, а не масивами.)
import type { UsersFilter } from "./admin";

export const USER_FILTERS: { value: UsersFilter; label: string }[] = [
  { value: "client", label: "Клієнти" },
  { value: "trainer", label: "Тренери" },
  { value: "admins", label: "Адміни" },
];
