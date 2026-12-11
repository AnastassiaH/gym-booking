// Помилки бази даних, спільні для кількох Server Actions.
// Окремий файл без "use server": усе, що експортує файл з "use server",
// стає серверною дією, яку можна викликати з браузера.

// Коди помилок PostgreSQL
const UNIQUE_VIOLATION = "23505"; // спрацював унікальний індекс
const EXCLUSION_VIOLATION = "23P01"; // спрацював exclusion constraint (перетин записів у часі)

function errorCode(error: unknown) {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code ?? e?.cause?.code;
}

export function isUniqueViolation(error: unknown) {
  return errorCode(error) === UNIQUE_VIOLATION;
}

// Час уже зайнятий: або той самий початок (унікальний індекс), або перетин (exclusion constraint)
export function isSlotTakenError(error: unknown) {
  const code = errorCode(error);
  return code === UNIQUE_VIOLATION || code === EXCLUSION_VIOLATION;
}
