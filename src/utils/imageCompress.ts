/**
 * Client-side WebP resizing & compression using <canvas>.
 * Automatically strips EXIF metadata (privacy requirement for citizen reports, Section 5.1)
 * and produces both full (1600px) and thumbnail (400px) variants for news uploads (Section 11.1).
 */

export interface CompressedImage {
  blob: Blob;
  width: number;
  height: number;
  mime: string;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('تعذر قراءة الصورة المختارة'));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('فشل ضغط الصورة'));
        else resolve(blob);
      },
      mime,
      quality
    );
  });
}

export async function compressImageToWebP(
  file: File,
  maxWidth = 1600,
  targetMaxBytes = 300 * 1024
): Promise<CompressedImage> {
  const img = await loadImageFromFile(file);
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas غير متاح');

  ctx.drawImage(img, 0, 0, width, height);

  let quality = 0.82;
  let mime = 'image/webp';
  let blob = await canvasToBlob(canvas, mime, quality);

  // Fallback to jpeg if browser doesn't support webp encoding
  if (blob.type !== 'image/webp') {
    mime = 'image/jpeg';
    blob = await canvasToBlob(canvas, mime, quality);
  }

  while (blob.size > targetMaxBytes && quality > 0.4) {
    quality -= 0.1;
    blob = await canvasToBlob(canvas, mime, quality);
  }

  return { blob, width, height, mime };
}
