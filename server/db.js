/**
 * Database connection (Neon Postgres via Vercel, or any Postgres).
 * Server only: never import this from src/.
 */
import postgres from "postgres";

let sql;

export function db() {
  if (!sql) {
    // Vercel's Neon connection may add a name prefix (e.g. STORAGE_DATABASE_URL).
    const url = process.env.DATABASE_URL || process.env.STORAGE_DATABASE_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    sql = postgres(url, {
      prepare: false, // required by connection poolers (Neon, Supabase)
      max: 1,
      idle_timeout: 20,
      ssl: local ? false : "require",
    });
  }
  return sql;
}

export async function getSettings(tx = db()) {
  const rows = await tx`select key, value from settings`;
  const s = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    passMark: Number(s.pass_mark ?? 70),
    cohort: s.cohort ?? "",
    courseName: s.course_name ?? "Virtual Assistant Training",
  };
}
