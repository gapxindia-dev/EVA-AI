import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth/session";
import { getUserSettings } from "@/lib/db/users";
import { getProviderStatus } from "@/lib/config/env";
import { DEFAULT_SETTINGS } from "@/lib/types";

export async function GET() {
  try {
    const user = await getSessionUser();
    const providers = getProviderStatus();
    if (!user) {
      return NextResponse.json({
        authenticated: false,
        user: null,
        settings: DEFAULT_SETTINGS,
        providers,
      });
    }
    const settings = await getUserSettings(user.userId);
    return NextResponse.json({
      authenticated: true,
      user,
      settings,
      providers,
    });
  } catch (err) {
    console.error("[EVA Session GET]", err instanceof Error ? err.message : err);
    return NextResponse.json({
      authenticated: false,
      user: null,
      settings: DEFAULT_SETTINGS,
      providers: getProviderStatus(),
    });
  }
}
