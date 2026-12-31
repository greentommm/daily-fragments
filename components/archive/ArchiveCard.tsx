"use client";

import Link from "next/link";
import { useState } from "react";
import { Download, Star, Trash2 } from "lucide-react";
import ArtworkCanvas from "@/components/artwork/ArtworkCanvas";
import { formatShortDate } from "@/lib/date";
import type { Artwork } from "@/types";

interface ArchiveCardProps {
  artwork: Artwork;
  multipleForDate: boolean;
  onExport: (artwork: Artwork, multipleForDate: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onToggleFavorite: (id: string) => Promise<void>;
}

export default function ArchiveCard({
  artwork,
  multipleForDate,
  onExport,
  onDelete,
  onToggleFavorite,
}: ArchiveCardProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      await onExport(artwork, multipleForDate);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <article className="flex flex-col border border-[#D8D7D2] bg-[#F5F4F0] transition-colors hover:border-[#171717]">
      <Link
        href={`/artwork/${artwork.id}`}
        className="block border-b border-[#D8D7D2] focus-visible:outline-offset-[-2px]"
      >
        <ArtworkCanvas
          composition={artwork}
          ariaLabel={`Saved artwork from ${artwork.date}`}
        />
      </Link>

      <div className="flex flex-col gap-3 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              href={`/artwork/${artwork.id}`}
              className="block truncate text-sm font-normal text-[#171717] hover:underline underline-offset-4"
            >
              {formatShortDate(artwork.date)}
            </Link>
            <p className="mt-0.5 font-mono text-[11px] text-[#777777]">
              {artwork.fragmentSnapshots.length}{" "}
              {artwork.fragmentSnapshots.length === 1 ? "fragment" : "fragments"}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void onToggleFavorite(artwork.id)}
            aria-label={
              artwork.isFavorite ? "Remove favorite" : "Mark as favorite"
            }
            title={artwork.isFavorite ? "Day's favorite" : "Mark as favorite"}
            className="flex h-7 w-7 shrink-0 items-center justify-center text-[#777777] transition-colors hover:text-[#171717]"
          >
            <Star
              className={`h-3.5 w-3.5 ${
                artwork.isFavorite ? "text-[#171717]" : ""
              }`}
              fill={artwork.isFavorite ? "currentColor" : "none"}
              strokeWidth={1.5}
            />
          </button>
        </div>

        {confirmDelete ? (
          <div className="flex items-center justify-between gap-2 border-t border-[#D8D7D2] pt-2.5">
            <span className="font-mono text-[10px] uppercase text-[#171717]">
              Delete?
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void onDelete(artwork.id)}
                className="border border-[#171717] bg-[#171717] px-2.5 py-1 font-mono text-[10px] uppercase text-[#F5F4F0]"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="border border-[#D8D7D2] px-2.5 py-1 font-mono text-[10px] uppercase text-[#777777]"
              >
                No
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between border-t border-[#D8D7D2] pt-2.5">
            <button
              type="button"
              onClick={() => void handleExport()}
              disabled={isExporting}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.04em] text-[#777777] transition-colors hover:text-[#171717] disabled:opacity-40"
            >
              <Download className="h-3 w-3" strokeWidth={1.5} />
              {isExporting ? "Exporting…" : "PNG"}
            </button>

            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              aria-label="Delete artwork"
              className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.04em] text-[#777777] transition-colors hover:text-[#171717]"
            >
              <Trash2 className="h-3 w-3" strokeWidth={1.5} />
              Delete
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
