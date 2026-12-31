"use client";

import ArchiveCard from "@/components/archive/ArchiveCard";
import type { Artwork } from "@/types";

interface ArchiveGridProps {
  artworks: Artwork[];
  onExport: (artwork: Artwork, multipleForDate: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToggleFavorite: (id: string) => Promise<void>;
}

export default function ArchiveGrid({
  artworks,
  onExport,
  onDelete,
  onToggleFavorite,
}: ArchiveGridProps) {
  const countsByDate = new Map<string, number>();
  for (const artwork of artworks) {
    countsByDate.set(artwork.date, (countsByDate.get(artwork.date) ?? 0) + 1);
  }

  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {artworks.map((artwork) => (
        <ArchiveCard
          key={artwork.id}
          artwork={artwork}
          multipleForDate={(countsByDate.get(artwork.date) ?? 0) > 1}
          onExport={onExport}
          onDelete={onDelete}
          onToggleFavorite={onToggleFavorite}
        />
      ))}
    </div>
  );
}
