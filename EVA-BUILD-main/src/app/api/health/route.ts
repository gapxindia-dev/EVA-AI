import { NextResponse } from "next/server";
import { getProviderStatus } from "@/lib/config/env";
import { getDbPool, isDatabaseConfigured } from "@/lib/db/pool";

export async function GET() {
  const providers = getProviderStatus();
  let databaseReachable = false;

  if (isDatabaseConfigured()) {
    try {
      const pool = getDbPool();
      await pool.query("SELECT 1");
      databaseReachable = true;
    } catch {
      databaseReachable = false;
    }
  }

  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    providers: {
      ...providers,
      databaseReachable,
    },
  });
}
