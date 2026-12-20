import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth/session";
import { exportUserData } from "@/lib/db/users";
import { toUserErrorResponse } from "@/lib/security/errors";

export async function GET() {
  try {
    const user = await requireUser();
    const data = await exportUserData(user.userId);
    return new NextResponse(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="eva-account-data.json"`,
      },
    });
  } catch (err) {
    const res = toUserErrorResponse(err, "Could not export your data.");
    return NextResponse.json(res.body, { status: res.status });
  }
}
