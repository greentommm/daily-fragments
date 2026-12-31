import { generateId } from "@/lib/fragments";
import { generateSeed } from "@/lib/random";
import {
  CANVAS_CONFIG,
  ensureTypographyFontsLoaded,
  generateCompositionLayout,
} from "@/lib/typography";
import type { Artwork, Fragment, FragmentSnapshot } from "@/types";

export function toFragmentSnapshots(fragments: Fragment[]): FragmentSnapshot[] {
  return fragments.map((f) => ({
    id: f.id,
    content: f.content,
  }));
}

/**
 * Creates a complete unsaved Artwork object from fragments and a seed.
 * Uses an offscreen canvas context for accurate browser font measurement.
 */
export async function composeArtwork(
  date: string,
  fragments: FragmentSnapshot[],
  seed: number = generateSeed()
): Promise<Artwork> {
  await ensureTypographyFontsLoaded();

  const canvas = document.createElement("canvas");
  canvas.width = CANVAS_CONFIG.width;
  canvas.height = CANVAS_CONFIG.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize 2D canvas context for typography layout.");
  }

  const composition = generateCompositionLayout(ctx, fragments, seed, CANVAS_CONFIG);

  return {
    id: generateId(),
    date,
    seed,
    fragmentIds: fragments.map((f) => f.id),
    fragmentSnapshots: fragments.map((f) => ({ id: f.id, content: f.content })),
    layout: composition.layout,
    background: composition.background,
    width: composition.width,
    height: composition.height,
    algorithmVersion: composition.algorithmVersion,
    createdAt: Date.now(),
    isFavorite: false,
  };
}
