export const MAX_AVATAR_BYTES = 60 * 1024;
export const MAX_INPUT_AVATAR_BYTES = 8 * 1024 * 1024;
export const ALLOWED_AVATAR_INPUT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export interface OptimizedAvatarResult {
  file: File;
  sizeBytes: number;
  width: number;
  mimeType: string;
}

const TARGET_DIMENSIONS = [320, 256, 192, 160, 128];
const TARGET_QUALITIES = [0.82, 0.72, 0.62, 0.52, 0.42, 0.34, 0.26];

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function loadImageSource(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, sx: number, sy: number, sSize: number, dSize: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, sx, sy, sSize, dSize) => {
        ctx.drawImage(bitmap, sx, sy, sSize, sSize, 0, 0, dSize, dSize);
      },
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("No pudimos leer la imagen seleccionada."));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, sx, sy, sSize, dSize) => {
        ctx.drawImage(img, sx, sy, sSize, sSize, 0, 0, dSize, dSize);
      },
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Center-crops to 1:1 square and compresses an uploaded image until <= 60 KB.
 */
export async function optimizeAvatarImage(
  file: File
): Promise<OptimizedAvatarResult> {
  if (!ALLOWED_AVATAR_INPUT_TYPES.has(file.type)) {
    throw new Error("Formato no compatible. Sube una imagen JPG, PNG o WebP.");
  }
  if (file.size > MAX_INPUT_AVATAR_BYTES) {
    throw new Error("La imagen original supera el límite de 8 MB.");
  }

  const source = await loadImageSource(file);
  try {
    const side = Math.min(source.width, source.height);
    if (side <= 0) {
      throw new Error("La imagen seleccionada no tiene dimensiones válidas.");
    }
    const sx = Math.floor((source.width - side) / 2);
    const sy = Math.floor((source.height - side) / 2);

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Tu navegador no pudo procesar la imagen.");
    }

    const probeCanvas = document.createElement("canvas");
    probeCanvas.width = 4;
    probeCanvas.height = 4;
    const probeWebp = await canvasToBlob(probeCanvas, "image/webp", 0.8);
    const preferredFormats: Array<"image/webp" | "image/jpeg"> =
      probeWebp && probeWebp.type === "image/webp"
        ? ["image/webp", "image/jpeg"]
        : ["image/jpeg"];

    for (const mimeType of preferredFormats) {
      for (const dim of TARGET_DIMENSIONS) {
        canvas.width = dim;
        canvas.height = dim;
        ctx.clearRect(0, 0, dim, dim);
        if (mimeType === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, dim, dim);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        source.draw(ctx, sx, sy, side, dim);

        for (const quality of TARGET_QUALITIES) {
          const blob = await canvasToBlob(canvas, mimeType, quality);
          if (!blob || blob.type !== mimeType) continue;
          if (blob.size <= MAX_AVATAR_BYTES) {
            const ext = mimeType === "image/webp" ? "webp" : "jpg";
            const optimizedFile = new File([blob], `avatar.${ext}`, {
              type: mimeType,
            });
            return {
              file: optimizedFile,
              sizeBytes: blob.size,
              width: dim,
              mimeType,
            };
          }
        }
      }
    }

    throw new Error(
      "No pudimos reducir esta imagen bajo 60 KB. Prueba con otra foto más simple."
    );
  } finally {
    source.cleanup();
  }
}
