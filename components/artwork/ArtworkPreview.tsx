"use client";

import ArtworkCanvas from "@/components/artwork/ArtworkCanvas";
import type { RenderCompositionInput } from "@/lib/canvas";

interface ArtworkPreviewProps {
  composition: RenderCompositionInput;
  date: string;
  seed: number;
  isGenerating?: boolean;
}

export default function ArtworkPreview({
  composition,
  date,
  seed,
  isGenerating = false,
}: ArtworkPreviewProps) {
  return (
    <div className="w-full max-w-[520px]">
      <div className="relative border border-[#D8D7D2] bg-[#F5F4F0]">
        <ArtworkCanvas
          composition={composition}
          ariaLabel={`Typographic composition for ${date}, seed ${seed}`}
          className={isGenerating ? "opacity-60 transition-opacity" : "transition-opacity"}
        />
      </div>
    </div>
  );
}
