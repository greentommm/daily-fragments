import {
  buildCanvasFontString,
  CANVAS_CONFIG,
  ensureTypographyFontsLoaded,
  measureWrappedBlock,
  resolveCanvasFontFamily,
} from "@/lib/typography";
import type { Artwork, CanvasBackground, TextLayout } from "@/types";

export function getContrastingInkColor(background: CanvasBackground): string {
  return background === "#171717" ? "#F5F4F0" : "#171717";
}

export interface RenderCompositionInput {
  background: CanvasBackground;
  layout: TextLayout[];
  width?: number;
  height?: number;
}

/**
 * Renders a typographic composition onto an HTMLCanvasElement at native
 * 1080 × 1350 resolution (or the artwork's stored dimensions).
 * Strictly monochrome typography only — no shapes, borders, or watermarks.
 */
export function renderCompositionToCanvas(
  canvas: HTMLCanvasElement,
  composition: RenderCompositionInput
): void {
  const width = composition.width ?? CANVAS_CONFIG.width;
  const height = composition.height ?? CANVAS_CONFIG.height;

  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not acquire 2D canvas context.");
  }

  // Fill strictly monochromatic ground
  ctx.save();
  ctx.fillStyle = composition.background;
  ctx.fillRect(0, 0, width, height);

  const inkColor = getContrastingInkColor(composition.background);
  ctx.fillStyle = inkColor;
  ctx.textBaseline = "middle";

  for (const item of composition.layout) {
    const family = item.fontCategory
      ? resolveCanvasFontFamily(item.fontCategory)
      : item.fontFamily;
    const style = item.fontStyle ?? "normal";

    ctx.save();
    ctx.font = buildCanvasFontString(
      item.fontSize,
      item.fontWeight,
      family,
      style
    );
    ctx.fillStyle = inkColor;
    ctx.textBaseline = "middle";
    ctx.textAlign = item.alignment;

    const measured = measureWrappedBlock(
      ctx,
      item.lines,
      item.fontSize,
      item.lineHeight
    );

    ctx.translate(item.x, item.y);
    ctx.rotate((item.rotation * Math.PI) / 180);

    const xOffset =
      item.alignment === "left"
        ? -measured.width / 2
        : item.alignment === "right"
          ? measured.width / 2
          : 0;

    const totalTextSpan =
      item.lines.length <= 1
        ? 0
        : (item.lines.length - 1) * measured.lineAdvance;
    const startY = -totalTextSpan / 2;

    for (let i = 0; i < item.lines.length; i++) {
      const lineY = startY + i * measured.lineAdvance;
      ctx.fillText(item.lines[i], xOffset, lineY);
    }

    ctx.restore();
  }

  ctx.restore();
}

/**
 * Exports an artwork to a clean 1080 × 1350 PNG Blob using an offscreen canvas,
 * ensuring no UI elements or watermarks are ever included.
 */
export async function exportArtworkToPngBlob(
  composition: RenderCompositionInput
): Promise<Blob> {
  await ensureTypographyFontsLoaded();

  const canvas = document.createElement("canvas");
  canvas.width = composition.width ?? CANVAS_CONFIG.width;
  canvas.height = composition.height ?? CANVAS_CONFIG.height;

  renderCompositionToCanvas(canvas, composition);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Canvas failed to generate PNG image."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}

export function buildExportFilename(
  date: string,
  uniqueSuffix?: string
): string {
  if (uniqueSuffix) {
    return `daily-fragments-${date}-${uniqueSuffix}.png`;
  }
  return `daily-fragments-${date}.png`;
}

export async function downloadArtworkPng(
  artwork: Pick<Artwork, "date" | "seed" | "background" | "layout" | "width" | "height">,
  multipleForDate = false
): Promise<void> {
  const blob = await exportArtworkToPngBlob({
    background: artwork.background,
    layout: artwork.layout,
    width: artwork.width,
    height: artwork.height,
  });

  const suffix = multipleForDate ? String(artwork.seed).slice(0, 6) : undefined;
  const filename = buildExportFilename(artwork.date, suffix);

  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
