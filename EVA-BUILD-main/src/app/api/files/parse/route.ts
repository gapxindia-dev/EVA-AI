import { NextResponse } from "next/server";
import { parseUploadedDocument } from "@/lib/files/parser";
import { toUserErrorResponse } from "@/lib/security/errors";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please select a document to upload." }, { status: 400 });
    }
    const parsed = await parseUploadedDocument(file);
    return NextResponse.json(parsed);
  } catch (err) {
    const res = toUserErrorResponse(err, "Could not read this document.");
    return NextResponse.json(res.body, { status: res.status });
  }
}
