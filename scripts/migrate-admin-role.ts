// Одноразова міграція: права адміна переїжджають з колонки role у admin_role.
// Роль стає "звичайною": trainer, якщо є профіль тренера, інакше client.
// Запускати ПІСЛЯ npm run db:push. Повторний запуск безпечний.
import { config } from "dotenv";
config({ path: ".env.local" });

async function main() {
  const { db } = await import("../src/db");
  const { sql } = await import("drizzle-orm");

  const result = await db.execute(sql`
    UPDATE "user" u
    SET admin_role = u.role,
        role = CASE WHEN EXISTS (SELECT 1 FROM trainer_profiles tp WHERE tp.user_id = u.id) THEN 'trainer' ELSE 'client' END
    WHERE u.role IN ('admin', 'super_admin')
  `);

  console.log(`✅ Перенесено адмінів: ${result.rowCount ?? 0}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
