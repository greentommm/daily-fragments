export type CanvasBackground = "#F5F4F0" | "#171717";

export type TextAlignment = "left" | "center" | "right";

export type FontFamilyCategory = "sans" | "serif" | "mono";

export interface Fragment {
  id: string;
  content: string;
  date: string;
  createdAt: number;
  updatedAt: number;
}

export interface FragmentSnapshot {
  id: string;
  content: string;
}

export interface TextLayout {
  fragmentId: string;
  x: number;
  y: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: number;
  rotation: number;
  lineHeight: number;
  alignment: TextAlignment;
  lines: string[];
  fontCategory?: FontFamilyCategory;
  letterSpacing?: number;
  fontStyle?: "normal" | "italic";
}

export interface Artwork {
  id: string;
  date: string;
  seed: number;
  fragmentIds: string[];
  fragmentSnapshots: FragmentSnapshot[];
  layout: TextLayout[];
  background: CanvasBackground;
  width: number;
  height: number;
  algorithmVersion: number;
  createdAt: number;
  isFavorite: boolean;
}
