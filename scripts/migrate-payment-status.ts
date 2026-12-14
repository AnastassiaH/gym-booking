// Одноразова міграція даних: is_paid (true/false) → payment_status (paid/unpaid).
// Запускати ПІСЛЯ npm run db:push (коли колонка payment_status уже існує). Повторний запуск безпечний.
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { db } = await import("../src/db");
  const { sql } = await import("drizzle-orm");

  const result = await db.execute(sql`
    UPDATE packages
    SET payment_status = 'paid', paid_at = COALESCE(paid_at, created_at)
    WHERE is_paid = true AND payment_status <> 'paid'
  `);

  console.log(`✅ Перенесено оплачених пакетів: ${result.rowCount ?? 0}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
