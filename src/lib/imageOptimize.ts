export type MediaKind = 'icon' | 'cover' | 'screenshot';

export interface OptimizedImageResult {
  file: File;
  originalSize: number;
  optimizedSize: number;
  converted: boolean;
}

const MAX_DIM_BY_KIND: Record<MediaKind, number> = {
  icon: 512,
  cover: 1600,
  screenshot: 1600,
};

const QUALITY_BY_KIND: Record<MediaKind, number> = {
  icon: 0.88,
  cover: 0.84,
  screenshot: 0.84,
};

const SKIP_MIMES = new Set(['image/svg+xml', 'image/gif']);

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });
}

function replaceExt(name: string, nextExt: string): string {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  return `${base}.${nextExt}`;
}

/**
 * Resizes and compresses raster images to WebP in the browser before uploading to R2.
 * Preserves SVG/GIF untouched and falls back to the original file if compression doesn't reduce size.
 */
export async function optimizeImageForUpload(
  file: File,
  kind: MediaKind
): Promise<OptimizedImageResult> {
  const originalSize = file.size;

  if (
    typeof window === 'undefined' ||
    SKIP_MIMES.has(file.type) ||
    !file.type.startsWith('image/')
  ) {
    return { file, originalSize, optimizedSize: originalSize, converted: false };
  }

  // Already tiny WebP/AVIF (< 80 KB for cover/screenshot, < 40 KB for icon) -> upload immediately
  const skipThreshold = kind === 'icon' ? 40 * 1024 : 80 * 1024;
  if (
    (file.type === 'image/webp' || file.type === 'image/avif') &&
    originalSize <= skipThreshold
  ) {
    return { file, originalSize, optimizedSize: originalSize, converted: false };
  }

  let bitmap: ImageBitmap | null = null;
  try {
    bitmap = await createImageBitmap(file);
    const maxDim = MAX_DIM_BY_KIND[kind];
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file, originalSize, optimizedSize: originalSize, converted: false };
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, targetW, targetH);

    const quality = QUALITY_BY_KIND[kind];
    let blob = await canvasToBlob(canvas, 'image/webp', quality);
    let outMime = 'image/webp';
    let outExt = 'webp';

    // Safari / legacy fallback if WebP encoding returned PNG or null
    if (!blob || blob.type !== 'image/webp') {
      if (file.type === 'image/jpeg') {
        blob = await canvasToBlob(canvas, 'image/jpeg', quality);
        outMime = 'image/jpeg';
        outExt = 'jpg';
      } else {
        return { file, originalSize, optimizedSize: originalSize, converted: false };
      }
    }

    if (!blob || blob.size <= 0 || blob.size >= originalSize * 0.95) {
      return { file, originalSize, optimizedSize: originalSize, converted: false };
    }

    const optimizedFile = new File([blob], replaceExt(file.name || `${kind}.${outExt}`, outExt), {
      type: outMime,
      lastModified: Date.now(),
    });

    return {
      file: optimizedFile,
      originalSize,
      optimizedSize: optimizedFile.size,
      converted: true,
    };
  } catch {
    return { file, originalSize, optimizedSize: originalSize, converted: false };
  } finally {
    bitmap?.close();
  }
}
