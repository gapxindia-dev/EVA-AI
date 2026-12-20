import { NextResponse } from "next/server";
import { listElevenLabsVoices } from "@/lib/tts/elevenlabs";

export async function GET() {
  const result = await listElevenLabsVoices();
  return NextResponse.json(result);
}
