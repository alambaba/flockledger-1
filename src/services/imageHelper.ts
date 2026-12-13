const MAX_RECEIPT_BASE64_CHARS = 350_000;
const MAX_DIMENSION = 1280;

export async function compressImageFileToBase64(
  file: File,
  options?: { maxChars?: number; maxDimension?: number },
): Promise<string> {
  const maxChars = options?.maxChars ?? MAX_RECEIPT_BASE64_CHARS;
  const maxDim = options?.maxDimension ?? MAX_DIMENSION;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Failed to decode image'));
    image.src = dataUrl;
  });

  let width = img.width;
  let height = img.height;
  if (width > maxDim || height > maxDim) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.78;
  let result = canvas.toDataURL('image/jpeg', quality);
  let base64 = stripDataPrefix(result);

  while (base64.length > maxChars && quality > 0.25) {
    quality -= 0.12;
    result = canvas.toDataURL('image/jpeg', quality);
    base64 = stripDataPrefix(result);
  }

  if (base64.length > maxChars) {
    canvas.width = Math.max(1, Math.round(width * 0.65));
    canvas.height = Math.max(1, Math.round(height * 0.65));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    result = canvas.toDataURL('image/jpeg', 0.55);
    base64 = stripDataPrefix(result);
  }

  return base64.slice(0, maxChars);
}

export function compressCanvasToBase64(
  sourceCanvas: HTMLCanvasElement,
  options?: { maxChars?: number; maxDimension?: number },
): string {
  const maxChars = options?.maxChars ?? 140_000;
  const maxDim = options?.maxDimension ?? 720;

  let width = sourceCanvas.width;
  let height = sourceCanvas.height;
  if (width > maxDim || height > maxDim) {
    const scale = Math.min(maxDim / width, maxDim / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.drawImage(sourceCanvas, 0, 0, width, height);

  let quality = 0.78;
  let result = canvas.toDataURL('image/jpeg', quality);
  let base64 = stripDataPrefix(result);

  while (base64.length > maxChars && quality > 0.25) {
    quality -= 0.12;
    result = canvas.toDataURL('image/jpeg', quality);
    base64 = stripDataPrefix(result);
  }

  if (base64.length > maxChars) {
    canvas.width = Math.max(1, Math.round(width * 0.65));
    canvas.height = Math.max(1, Math.round(height * 0.65));
    ctx.drawImage(sourceCanvas, 0, 0, canvas.width, canvas.height);
    result = canvas.toDataURL('image/jpeg', 0.55);
    base64 = stripDataPrefix(result);
  }

  return base64.slice(0, maxChars);
}

export function stripDataPrefix(dataUrlOrBase64: string): string {
  const idx = dataUrlOrBase64.indexOf(',');
  return idx >= 0 ? dataUrlOrBase64.slice(idx + 1) : dataUrlOrBase64;
}

export function toImageSrc(base64OrDataUrl: string | null | undefined): string | null {
  if (!base64OrDataUrl) return null;
  if (base64OrDataUrl.startsWith('data:')) return base64OrDataUrl;
  return `data:image/jpeg;base64,${base64OrDataUrl}`;
}
