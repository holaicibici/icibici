export const MAX_BIKE_PHOTO_BYTES = 350 * 1024;
export const MAX_INPUT_BIKE_PHOTO_BYTES = 12 * 1024 * 1024;
export const ALLOWED_BIKE_PHOTO_INPUT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export interface OptimizedBikePhotoResult {
  file: File;
  sizeBytes: number;
  width: number;
  height: number;
  mimeType: string;
}

const TARGET_MAX_EDGES = [1200, 960, 800, 640];
const TARGET_QUALITIES = [0.84, 0.76, 0.68, 0.58, 0.48, 0.38];

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function loadBikeImageSource(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, targetW: number, targetH: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    return {
      width: bitmap.width,
      height: bitmap.height,
      draw: (ctx, targetW, targetH) => {
        ctx.drawImage(bitmap, 0, 0, targetW, targetH);
      },
      cleanup: () => bitmap.close(),
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(new Error("No pudimos leer la imagen seleccionada."));
      el.src = objectUrl;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      draw: (ctx, targetW, targetH) => {
        ctx.drawImage(img, 0, 0, targetW, targetH);
      },
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

/**
 * Proportionally resizes and compresses a bicycle photo (preserving aspect ratio) until <= 350 KB.
 */
export async function optimizeBikePhotoImage(
  file: File
): Promise<OptimizedBikePhotoResult> {
  if (!ALLOWED_BIKE_PHOTO_INPUT_TYPES.has(file.type)) {
    throw new Error(
      "Formato no compatible. Sube una imagen JPG, PNG o WebP."
    );
  }
  if (file.size > MAX_INPUT_BIKE_PHOTO_BYTES) {
    throw new Error("La imagen original supera el límite de 12 MB.");
  }

  const source = await loadBikeImageSource(file);
  try {
    const maxDim = Math.max(source.width, source.height);
    if (source.width <= 0 || source.height <= 0 || maxDim <= 0) {
      throw new Error("La imagen seleccionada no tiene dimensiones válidas.");
    }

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
      for (const maxEdge of TARGET_MAX_EDGES) {
        const scale = Math.min(1, maxEdge / maxDim);
        const targetW = Math.max(1, Math.round(source.width * scale));
        const targetH = Math.max(1, Math.round(source.height * scale));

        canvas.width = targetW;
        canvas.height = targetH;
        ctx.clearRect(0, 0, targetW, targetH);
        if (mimeType === "image/jpeg") {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, targetW, targetH);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        source.draw(ctx, targetW, targetH);

        for (const quality of TARGET_QUALITIES) {
          const blob = await canvasToBlob(canvas, mimeType, quality);
          if (!blob || blob.type !== mimeType) continue;
          if (blob.size <= MAX_BIKE_PHOTO_BYTES) {
            const ext = mimeType === "image/webp" ? "webp" : "jpg";
            const optimizedFile = new File([blob], `bike-photo.${ext}`, {
              type: mimeType,
            });
            return {
              file: optimizedFile,
              sizeBytes: blob.size,
              width: targetW,
              height: targetH,
              mimeType,
            };
          }
        }
      }
    }

    throw new Error(
      "No pudimos reducir esta imagen bajo 350 KB. Prueba con otra foto más liviana."
    );
  } finally {
    source.cleanup();
  }
}
