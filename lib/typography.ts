import {
  createRandom,
  pickRandom,
  pickWeighted,
  randomRange,
  shuffleArray,
} from "@/lib/random";
import type {
  CanvasBackground,
  FontFamilyCategory,
  FragmentSnapshot,
  TextAlignment,
  TextLayout,
} from "@/types";

export const CANVAS_CONFIG = {
  width: 1080,
  height: 1350,
  ratio: 4 / 5,
  padding: 48,
} as const;

export const ALGORITHM_VERSION = 1;

const FONT_FALLBACKS: Record<FontFamilyCategory, string> = {
  sans: '"Inter", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Noto Sans JP", "Helvetica Neue", Arial, sans-serif',
  serif:
    '"Playfair Display", "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", Georgia, serif',
  mono: '"IBM Plex Mono", "Noto Sans Mono CJK JP", ui-monospace, SFMono-Regular, monospace',
};

const CSS_VAR_BY_CATEGORY: Record<FontFamilyCategory, string> = {
  sans: "--font-inter",
  serif: "--font-playfair",
  mono: "--font-ibm-plex-mono",
};

/**
 * Resolves the active browser font family stack for Canvas rendering, reading
 * next/font/google CSS variables so the exact loaded webfont face is used.
 */
export function resolveCanvasFontFamily(category: FontFamilyCategory): string {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return FONT_FALLBACKS[category];
  }
  const computed = getComputedStyle(document.documentElement)
    .getPropertyValue(CSS_VAR_BY_CATEGORY[category])
    .trim();
  if (!computed) {
    return FONT_FALLBACKS[category];
  }
  return `${computed}, ${FONT_FALLBACKS[category]}`;
}

/**
 * Waits for the three typographic families (sans, serif, mono) to finish loading
 * so Canvas measurements and draws never silently fall back to system Arial/Times.
 */
export async function ensureTypographyFontsLoaded(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) {
    return;
  }

  const families: FontFamilyCategory[] = ["sans", "serif", "mono"];
  const weights = [400, 500, 700];
  const loads: Promise<FontFace[]>[] = [];

  for (const category of families) {
    const family = resolveCanvasFontFamily(category);
    for (const weight of weights) {
      loads.push(document.fonts.load(`${weight} 32px ${family}`).catch(() => []));
    }
    if (category === "serif") {
      loads.push(
        document.fonts.load(`italic 400 32px ${family}`).catch(() => [])
      );
    }
  }

  await Promise.allSettled(loads);
  await document.fonts.ready;
}

export function buildCanvasFontString(
  fontSize: number,
  fontWeight: number,
  fontFamily: string,
  fontStyle: "normal" | "italic" = "normal"
): string {
  return `${fontStyle} ${fontWeight} ${Math.round(fontSize)}px ${fontFamily}`;
}

interface MeasuredBlock {
  lines: string[];
  width: number;
  height: number;
  lineAdvance: number;
}

function isCJKChar(ch: string): boolean {
  const code = ch.charCodeAt(0);
  return (
    (code >= 0x3000 && code <= 0x9fff) ||
    (code >= 0xf900 && code <= 0xfaff) ||
    (code >= 0xff00 && code <= 0xffef) ||
    (code >= 0xac00 && code <= 0xd7af)
  );
}

/**
 * Wraps text into lines that fit within maxWidth while preserving explicit
 * newlines and supporting both Latin word boundaries and Japanese/CJK scripts.
 */
export function wrapTextToLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split("\n");
  const result: string[] = [];

  for (const paragraph of paragraphs) {
    if (paragraph.length === 0) {
      result.push("");
      continue;
    }

    // Tokenize into words/spaces and individual CJK characters so both
    // English and Japanese wrap naturally without losing any characters.
    // Attach Japanese/CJK line-start forbidden punctuation (kinsoku shori)
    // to the preceding token so characters like "。" or "、" never orphan.
    const KINSOKU_HEAD = /^[。、.,!?！？）」』】〉》・ー]$/;
    const tokens: string[] = [];
    let buffer = "";
    for (const ch of Array.from(paragraph)) {
      if (ch === " " || ch === "\t") {
        if (buffer) {
          tokens.push(buffer);
          buffer = "";
        }
        tokens.push(ch);
      } else if (KINSOKU_HEAD.test(ch)) {
        if (buffer) {
          buffer += ch;
          tokens.push(buffer);
          buffer = "";
        } else if (tokens.length > 0 && tokens[tokens.length - 1].trim().length > 0) {
          tokens[tokens.length - 1] += ch;
        } else {
          tokens.push(ch);
        }
      } else if (isCJKChar(ch)) {
        if (buffer) {
          tokens.push(buffer);
          buffer = "";
        }
        tokens.push(ch);
      } else {
        buffer += ch;
      }
    }
    if (buffer) {
      tokens.push(buffer);
    }

    let currentLine = "";
    for (const token of tokens) {
      const candidate = currentLine + token;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine.trim().length > 0) {
        result.push(currentLine.trimEnd());
        currentLine = token.trimStart();
      } else {
        currentLine = token;
      }

      // If a single long unbroken token still exceeds maxWidth, split by character
      while (
        currentLine.length > 1 &&
        ctx.measureText(currentLine).width > maxWidth
      ) {
        const chars = Array.from(currentLine);
        let fitCount = 1;
        while (
          fitCount < chars.length &&
          ctx.measureText(chars.slice(0, fitCount + 1).join("")).width <= maxWidth
        ) {
          fitCount++;
        }
        result.push(chars.slice(0, fitCount).join(""));
        currentLine = chars.slice(fitCount).join("");
      }
    }

    if (currentLine.length > 0 || result.length === 0) {
      result.push(currentLine.trimEnd());
    }
  }

  return result;
}

export function measureWrappedBlock(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  fontSize: number,
  lineHeight: number
): MeasuredBlock {
  const lineAdvance = fontSize * lineHeight;
  let maxLineWidth = 0;

  for (const line of lines) {
    const metrics = ctx.measureText(line);
    const width = Math.max(
      metrics.width,
      (metrics.actualBoundingBoxLeft ?? 0) +
        (metrics.actualBoundingBoxRight ?? 0)
    );
    if (width > maxLineWidth) {
      maxLineWidth = width;
    }
  }

  // Account for ascenders/descenders on first & last line so rotated AABB never clips
  const verticalPad = fontSize * 0.24;
  const height =
    lines.length <= 1
      ? fontSize + verticalPad
      : (lines.length - 1) * lineAdvance + fontSize + verticalPad;

  return {
    lines,
    width: Math.max(maxLineWidth, fontSize * 0.5),
    height,
    lineAdvance,
  };
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  area: number;
  fontSize: number;
}

function computeRotatedBounds(
  cx: number,
  cy: number,
  width: number,
  height: number,
  rotationDeg: number
): Box {
  const rad = (rotationDeg * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const rotW = width * cos + height * sin;
  const rotH = width * sin + height * cos;
  return {
    left: cx - rotW / 2,
    top: cy - rotH / 2,
    right: cx + rotW / 2,
    bottom: cy + rotH / 2,
    width: rotW,
    height: rotH,
    area: rotW * rotH,
    fontSize: 0,
  };
}

function intersectionArea(a: Box, b: Box): number {
  const xOverlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const yOverlap = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return xOverlap * yOverlap;
}

type CompositionArchetype =
  | "asymmetric_diagonal"
  | "monolithic_contrast"
  | "editorial_drift"
  | "clustered_tension";

interface PreparedItem {
  fragment: FragmentSnapshot;
  fontCategory: FontFamilyCategory;
  fontFamily: string;
  fontWeight: number;
  fontStyle: "normal" | "italic";
  fontSize: number;
  lineHeight: number;
  alignment: TextAlignment;
  rotation: number;
  lines: string[];
  blockWidth: number;
  blockHeight: number;
  tier: "hero" | "anchor" | "body" | "note";
}

export interface GeneratedComposition {
  background: CanvasBackground;
  layout: TextLayout[];
  width: number;
  height: number;
  algorithmVersion: number;
}

/**
 * Generates a deterministic experimental monochrome typographic composition
 * from a set of fragments and a numeric seed.
 */
export function generateCompositionLayout(
  ctx: CanvasRenderingContext2D,
  fragments: FragmentSnapshot[],
  seed: number,
  config: { width: number; height: number; padding: number } = CANVAS_CONFIG
): GeneratedComposition {
  const rand = createRandom(seed);
  const { width, height, padding } = config;
  const printableW = width - padding * 2;
  const printableH = height - padding * 2;

  // Choose strictly monochromatic light or dark ground
  const background: CanvasBackground = rand() < 0.54 ? "#F5F4F0" : "#171717";

  if (fragments.length === 0) {
    return {
      background,
      layout: [],
      width,
      height,
      algorithmVersion: ALGORITHM_VERSION,
    };
  }

  // Pick a subtle compositional archetype for this seed to create distinct visual rhythm
  const archetype = pickRandom<CompositionArchetype>(rand, [
    "asymmetric_diagonal",
    "monolithic_contrast",
    "editorial_drift",
    "clustered_tension",
  ]);
  const flipHorizontal = rand() < 0.5;
  const flipVertical = rand() < 0.5;

  // Shuffle fragment order deterministically
  const shuffled = shuffleArray(rand, fragments);

  // Choose which fragments become oversized focal points (prefer shorter/medium text)
  const count = shuffled.length;
  const heroCount = count === 1 ? 1 : count <= 3 ? 1 : count <= 7 ? 2 : Math.min(3, Math.ceil(count * 0.22));
  const anchorCount = count <= 2 ? 0 : Math.min(2, Math.ceil(count * 0.25));

  // Rank candidates for hero suitability: shorter fragments with random jitter
  const scoredForHero = shuffled.map((f, idx) => ({
    idx,
    score: Math.min(f.content.length, 140) * 0.55 + rand() * 55,
  }));
  scoredForHero.sort((a, b) => a.score - b.score);

  const tierByIndex = new Map<number, "hero" | "anchor" | "body" | "note">();
  for (let i = 0; i < scoredForHero.length; i++) {
    const idx = scoredForHero[i].idx;
    if (i < heroCount) {
      tierByIndex.set(idx, "hero");
    } else if (i < heroCount + anchorCount) {
      tierByIndex.set(idx, "anchor");
    } else {
      tierByIndex.set(idx, rand() < 0.45 ? "note" : "body");
    }
  }

  // Assign typography parameters and wrap/measure each fragment
  const prepared: PreparedItem[] = shuffled.map((fragment, idx) => {
    const tier = tierByIndex.get(idx) ?? "body";
    const charLen = fragment.content.length;

    // Weighted font family choice per tier for expressive editorial contrast
    const fontCategory = pickWeighted<FontFamilyCategory>(
      rand,
      tier === "hero"
        ? [
            { value: "serif", weight: 42 },
            { value: "sans", weight: 42 },
            { value: "mono", weight: 16 },
          ]
        : tier === "note"
          ? [
              { value: "mono", weight: 52 },
              { value: "sans", weight: 30 },
              { value: "serif", weight: 18 },
            ]
          : [
              { value: "sans", weight: 40 },
              { value: "serif", weight: 32 },
              { value: "mono", weight: 28 },
            ]
    );

    const fontFamily = resolveCanvasFontFamily(fontCategory);
    const fontStyle: "normal" | "italic" =
      fontCategory === "serif" && rand() < 0.34 ? "italic" : "normal";

    const fontWeight = pickWeighted<number>(
      rand,
      tier === "hero"
        ? [
            { value: 700, weight: 55 },
            { value: 500, weight: 25 },
            { value: 400, weight: 20 },
          ]
        : tier === "anchor"
          ? [
              { value: 700, weight: 35 },
              { value: 500, weight: 35 },
              { value: 400, weight: 30 },
            ]
          : [
              { value: 400, weight: 60 },
              { value: 500, weight: 28 },
              { value: 700, weight: 12 },
            ]
    );

    // Weighted font size within spec range [18, 110]
    let fontSize: number;
    if (tier === "hero") {
      fontSize = randomRange(rand, 76, 110);
    } else if (tier === "anchor") {
      fontSize = randomRange(rand, 48, 72);
    } else if (tier === "body") {
      fontSize = randomRange(rand, 26, 44);
    } else {
      fontSize = randomRange(rand, 18, 25);
    }

    // Gently adapt font size for very long passages so they stay crisp & unclipped
    if (charLen > 160) {
      fontSize = Math.min(fontSize, randomRange(rand, 22, 34));
    } else if (charLen > 90 && tier === "hero") {
      fontSize = Math.min(fontSize, randomRange(rand, 56, 76));
    }

    // Tighten leading slightly on oversized headlines, loosen on small mono/body
    const lineHeight =
      tier === "hero"
        ? randomRange(rand, 0.9, 1.14)
        : tier === "note"
          ? randomRange(rand, 1.15, 1.5)
          : randomRange(rand, 0.98, 1.38);

    const alignment = pickWeighted<TextAlignment>(rand, [
      { value: "left", weight: 50 },
      { value: "right", weight: 28 },
      { value: "center", weight: 22 },
    ]);

    // Rotation within [-15°, +15°], with a mix of crisp straight/near-straight
    // editorial lines and expressive tilted statements
    let rotation: number;
    const rotRoll = rand();
    if (rotRoll < 0.28) {
      rotation = 0;
    } else if (rotRoll < 0.58) {
      rotation = randomRange(rand, -5.5, 5.5);
    } else {
      rotation = randomRange(rand, -15, 15);
    }
    rotation = Math.round(rotation * 10) / 10;

    // Choose an organic column width for wrapping
    const maxWidthFactor =
      tier === "hero"
        ? randomRange(rand, 0.58, 0.88)
        : tier === "anchor"
          ? randomRange(rand, 0.44, 0.76)
          : randomRange(rand, 0.34, 0.68);
    let maxLineWidth = printableW * maxWidthFactor;

    // Fit check: guarantee the rotated block fits comfortably inside printable bounds
    let lines: string[] = [];
    let blockWidth = 0;
    let blockHeight = 0;

    for (let attempt = 0; attempt < 16; attempt++) {
      ctx.font = buildCanvasFontString(fontSize, fontWeight, fontFamily, fontStyle);
      lines = wrapTextToLines(ctx, fragment.content, maxLineWidth);
      const measured = measureWrappedBlock(ctx, lines, fontSize, lineHeight);
      blockWidth = measured.width;
      blockHeight = measured.height;

      const testBox = computeRotatedBounds(
        width / 2,
        height / 2,
        blockWidth,
        blockHeight,
        rotation
      );

      if (testBox.width <= printableW * 0.96 && testBox.height <= printableH * 0.82) {
        break;
      }

      // First try widening the wrap column, then gently reducing font size (min 18px)
      if (maxLineWidth < printableW * 0.9 && testBox.height > printableH * 0.75) {
        maxLineWidth = Math.min(printableW * 0.92, maxLineWidth * 1.15);
      } else if (fontSize > 18) {
        fontSize = Math.max(18, fontSize * 0.88);
      } else {
        // Reduce rotation angle as a last resort for extremely large text blocks
        rotation = rotation * 0.5;
      }
    }

    return {
      fragment,
      fontCategory,
      fontFamily,
      fontWeight,
      fontStyle,
      fontSize: Math.round(fontSize),
      lineHeight: Math.round(lineHeight * 100) / 100,
      alignment,
      rotation: Math.round(rotation * 10) / 10,
      lines,
      blockWidth,
      blockHeight,
      tier,
    };
  });

  // Place largest/most dominant elements first so smaller elements compose around them
  const placementOrder = [...prepared].sort((a, b) => {
    const areaA = a.blockWidth * a.blockHeight;
    const areaB = b.blockWidth * b.blockHeight;
    return areaB - areaA;
  });

  const placedBoxes: Box[] = [];
  const placedLayouts: TextLayout[] = [];

  for (let i = 0; i < placementOrder.length; i++) {
    const item = placementOrder[i];
    const sampleBounds = computeRotatedBounds(
      0,
      0,
      item.blockWidth,
      item.blockHeight,
      item.rotation
    );

    const minX = padding + sampleBounds.width / 2;
    const maxX = width - padding - sampleBounds.width / 2;
    const minY = padding + sampleBounds.height / 2;
    const maxY = height - padding - sampleBounds.height / 2;

    const safeMinX = Math.min(minX, width / 2);
    const safeMaxX = Math.max(maxX, width / 2);
    const safeMinY = Math.min(minY, height / 2);
    const safeMaxY = Math.max(maxY, height / 2);

    const candidateCount = 36;
    let bestX = width / 2;
    let bestY = height / 2;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let c = 0; c < candidateCount; c++) {
      let nx = rand();
      let ny = rand();

      // Apply subtle archetype spatial bias on ~65% of candidates so each seed
      // has asymmetric tension & negative space without feeling gridded
      if (c < 24) {
        if (archetype === "asymmetric_diagonal") {
          const t = (i + rand() * 0.7) / Math.max(1, placementOrder.length);
          nx = Math.min(1, Math.max(0, t * 0.75 + rand() * 0.45 - 0.1));
          ny = Math.min(1, Math.max(0, t * 0.8 + rand() * 0.35 - 0.08));
        } else if (archetype === "monolithic_contrast") {
          if (item.tier === "hero") {
            ny = rand() * 0.35;
          } else {
            ny = 0.32 + rand() * 0.68;
          }
        } else if (archetype === "editorial_drift") {
          // Push asymmetrically toward margins, creating interior tension
          nx = rand() < 0.55 ? rand() * 0.35 : 0.62 + rand() * 0.38;
        } else if (archetype === "clustered_tension") {
          if (item.tier === "note") {
            // Small notes float out into negative space
            nx = rand() < 0.5 ? rand() * 0.25 : 0.75 + rand() * 0.25;
            ny = rand() < 0.5 ? rand() * 0.25 : 0.75 + rand() * 0.25;
          } else {
            nx = 0.18 + rand() * 0.64;
            ny = 0.18 + rand() * 0.64;
          }
        }

        if (flipHorizontal) nx = 1 - nx;
        if (flipVertical) ny = 1 - ny;
      }

      const cx = safeMinX + nx * (safeMaxX - safeMinX);
      const cy = safeMinY + ny * (safeMaxY - safeMinY);

      const candidateBox = computeRotatedBounds(
        cx,
        cy,
        item.blockWidth,
        item.blockHeight,
        item.rotation
      );
      candidateBox.fontSize = item.fontSize;

      // Score overlap: allow & lightly embrace modest experimental overlap (5-24%),
      // but strongly penalize heavy occlusion that harms legibility.
      let score = 0;
      let overlapCount = 0;

      for (const existing of placedBoxes) {
        const inter = intersectionArea(candidateBox, existing);
        if (inter <= 0) continue;

        overlapCount++;
        const minArea = Math.max(1, Math.min(candidateBox.area, existing.area));
        const ratio = inter / minArea;

        // Contrast in scale makes overlap look deliberate and legible;
        // two identical-size blocks overlapping heavily looks messy.
        const sizeRatio =
          Math.max(item.fontSize, existing.fontSize) /
          Math.max(1, Math.min(item.fontSize, existing.fontSize));

        if (ratio > 0.36) {
          score += 220 * (ratio - 0.2) * (sizeRatio < 1.35 ? 1.8 : 1.0);
        } else if (ratio > 0.16) {
          score += 40 * ratio * (sizeRatio < 1.3 ? 1.5 : 0.85);
        } else if (ratio > 0.03) {
          // Gentle experimental overlap between contrasting scales is a plus
          score += sizeRatio >= 1.5 ? -8 : 6;
        }
      }

      // Avoid piling more than 2 fragments onto the exact same spot
      if (overlapCount >= 3) {
        score += overlapCount * 35;
      }

      // Slight random jitter so placement remains organic
      score += rand() * 8;

      if (score < bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }

    const finalBox = computeRotatedBounds(
      bestX,
      bestY,
      item.blockWidth,
      item.blockHeight,
      item.rotation
    );
    finalBox.fontSize = item.fontSize;
    placedBoxes.push(finalBox);

    placedLayouts.push({
      fragmentId: item.fragment.id,
      x: Math.round(bestX * 10) / 10,
      y: Math.round(bestY * 10) / 10,
      fontSize: item.fontSize,
      fontFamily: item.fontFamily,
      fontWeight: item.fontWeight,
      rotation: item.rotation,
      lineHeight: item.lineHeight,
      alignment: item.alignment,
      lines: item.lines,
      fontCategory: item.fontCategory,
      fontStyle: item.fontStyle,
    });
  }

  // Randomize final layer / drawing order deterministically
  const randomizedLayerOrder = shuffleArray(rand, placedLayouts);

  return {
    background,
    layout: randomizedLayerOrder,
    width,
    height,
    algorithmVersion: ALGORITHM_VERSION,
  };
}
