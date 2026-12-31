"use client";

import { useEffect, useRef } from "react";
import {
  renderCompositionToCanvas,
  type RenderCompositionInput,
} from "@/lib/canvas";
import { CANVAS_CONFIG, ensureTypographyFontsLoaded } from "@/lib/typography";

interface ArtworkCanvasProps {
  composition: RenderCompositionInput;
  className?: string;
  ariaLabel?: string;
}

export default function ArtworkCanvas({
  composition,
  className = "",
  ariaLabel = "Generated typographic artwork",
}: ArtworkCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      if (cancelled || !canvasRef.current) return;
      renderCompositionToCanvas(canvasRef.current, composition);
    };

    // Draw immediately and re-draw once all webfonts are confirmed ready
    draw();
    void ensureTypographyFontsLoaded().then(() => {
      draw();
    });

    return () => {
      cancelled = true;
    };
  }, [composition]);

  return (
    <canvas
      ref={canvasRef}
      width={composition.width ?? CANVAS_CONFIG.width}
      height={composition.height ?? CANVAS_CONFIG.height}
      aria-label={ariaLabel}
      role="img"
      className={`block aspect-[4/5] w-full ${className}`}
    />
  );
}
