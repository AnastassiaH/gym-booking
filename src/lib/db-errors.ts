// Помилки бази даних, спільні для кількох Server Actions.
// Окремий файл без "use server": усе, що експортує файл з "use server",
// стає серверною дією, яку можна викликати з браузера.

// Код помилки PostgreSQL "порушено унікальність" (спрацював унікальний індекс)
const UNIQUE_VIOLATION = "23505";

export function isUniqueViolation(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === UNIQUE_VIOLATION || e?.cause?.code === UNIQUE_VIOLATION;
}
