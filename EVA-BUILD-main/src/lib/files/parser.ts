import mammoth from "mammoth";
import { EvaError } from "@/lib/security/errors";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB: safely below Vercel function body limits

export const ALLOWED_DOC_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"];
export const ALLOWED_IMAGE_MIMES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
];

export async function parseUploadedDocument(file: File): Promise<{
  filename: string;
  mimeType: string;
  sizeBytes: number;
  text: string;
}> {
  if (file.size === 0) {
    throw new EvaError("The uploaded file is empty.", 400, "EMPTY_FILE");
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new EvaError(
      "File is too large. Please upload a file under 4 MB.",
      413,
      "FILE_TOO_LARGE"
    );
  }

  const filename = file.name.slice(0, 200);
  const lower = filename.toLowerCase();
  const buffer = Buffer.from(await file.arrayBuffer());

  if (lower.endsWith(".txt") || lower.endsWith(".md") || file.type === "text/plain") {
    return {
      filename,
      mimeType: "text/plain",
      sizeBytes: file.size,
      text: buffer.toString("utf8").trim(),
    };
  }

  if (
    lower.endsWith(".docx") ||
    file.type ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return {
      filename,
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      sizeBytes: file.size,
      text: result.value.trim(),
    };
  }

  if (lower.endsWith(".pdf") || file.type === "application/pdf") {
    const { extractText } = await import("unpdf");
    const uint8 = new Uint8Array(buffer);
    const result = await extractText(uint8, { mergePages: true });
    const text = Array.isArray(result.text)
      ? result.text.join("\n\n").trim()
      : String(result.text ?? "").trim();
    return {
      filename,
      mimeType: "application/pdf",
      sizeBytes: file.size,
      text,
    };
  }

  throw new EvaError(
    "This document format is not supported. Please upload a PDF, DOCX, or TXT file.",
    415,
    "UNSUPPORTED_FORMAT"
  );
}
