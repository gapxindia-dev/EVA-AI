import { Pool } from "pg";
import { getServerEnv } from "@/lib/config/env";
import { EvaError } from "@/lib/security/errors";

declare global {
  // eslint-disable-next-line no-var
  var __evaPgPool: Pool | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(getServerEnv().databaseUrl);
}

export function getDbPool(): Pool {
  const { databaseUrl } = getServerEnv();
  if (!databaseUrl) {
    throw new EvaError(
      "Database is not configured yet. Please set DATABASE_URL in your server environment.",
      503,
      "DATABASE_NOT_CONFIGURED"
    );
  }

  if (!globalThis.__evaPgPool) {
    globalThis.__evaPgPool = new Pool({
      connectionString: databaseUrl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
      ssl:
        databaseUrl.includes("sslmode=require") || databaseUrl.includes("supabase")
          ? { rejectUnauthorized: false }
          : undefined,
    });
  }

  return globalThis.__evaPgPool;
}
