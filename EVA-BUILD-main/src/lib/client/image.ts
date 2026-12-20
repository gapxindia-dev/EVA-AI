/**
 * Shrinks a photo in the browser before upload. Phone cameras routinely produce 5–12 MB
 * images, which exceed the server's 4 MB request limit and made the AI calls fail.
 * Falls back to the original file if the browser can't decode it (e.g. HEIC outside Safari).
 */
export async function prepareImageForUpload(
  file: File,
  maxSide = 1600,
  quality = 0.85
): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality)
    );
    if (!blob || blob.size === 0) return file;
    // Only use the result if it actually helps.
    if (blob.size >= file.size && file.size < 3.5 * 1024 * 1024) return file;
    return new File([blob], "photo.jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** Reads a streamed text response, calling onText with the text so far. */
export async function readTextStream(
  res: Response,
  onText: (full: string) => void
): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    full += decoder.decode(value, { stream: true });
    onText(full);
  }
  return full;
}
