/**
 * Database connection (Supabase Postgres, or any Postgres).
 * Server only: never import this from src/.
 */
import postgres from "postgres";

let sql;

export function db() {
  if (!sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    sql = postgres(url, {
      prepare: false, // required by Supabase's connection pooler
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
