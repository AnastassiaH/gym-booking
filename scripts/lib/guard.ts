// Захист від запуску "руйнівних" скриптів (seed, reset) не на тій базі.
// Працюють лише там, де в .env.local явно написано DATABASE_ENV=development.
// На проді (Vercel) цієї змінної немає — і випадково стерти справжні дані неможливо.
export function assertDevDatabase(scriptName: string) {
  if (process.env.DATABASE_ENV !== "development") {
    console.error(
      `⛔ ${scriptName} видаляє дані, тому запускається лише на базі розробки.\n` +
        "   Додайте DATABASE_ENV=development у .env.local — і переконайтеся, що DATABASE_URL веде на гілку dev у Neon, а не на прод.",
    );
    process.exit(1);
  }
}
