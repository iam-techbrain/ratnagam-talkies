import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import * as schema from "./schema";

const globalDb = globalThis as typeof globalThis & { ratnagamDb?: ReturnType<typeof connect> };

function connect() {
  const { DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME } = process.env;
  if (!DB_USER || !DB_NAME) throw new Error("Set DB_USER and DB_NAME before starting the website.");
  const pool = createPool({
    host: DB_HOST || "127.0.0.1",
    port: DB_PORT ? Number(DB_PORT) : 3306,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    charset: "utf8mb4",
    connectionLimit: 5,
    idleTimeout: 30_000,
    enableKeepAlive: true,
  });
  return drizzle(pool, { schema, mode: "default" });
}

export function getDb() {
  return globalDb.ratnagamDb ??= connect();
}

export function isDuplicateKey(error: unknown) {
  if (!(error instanceof Error)) return false;
  const cause = error.cause ?? error;
  return typeof cause === "object" && cause !== null && "code" in cause && cause.code === "ER_DUP_ENTRY";
}
