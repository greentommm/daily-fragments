"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import ArchiveGrid from "@/components/archive/ArchiveGrid";
import { downloadArtworkPng } from "@/lib/canvas";
import {
  deleteArtwork,
  getAllArtworks,
  toggleFavoriteArtwork,
} from "@/lib/db";
import type { Artwork } from "@/types";

export default function ArchivePage() {
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    getAllArtworks()
      .then((loaded) => {
        if (cancelled) return;
        setArtworks(loaded);
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load saved artworks from local storage."
        );
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleExport = useCallback(
    async (artwork: Artwork, multipleForDate: boolean) => {
      setError(null);
      try {
        await downloadArtworkPng(artwork, multipleForDate);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to export PNG image."
        );
      }
    },
    []
  );

  const handleDelete = useCallback(async (id: string) => {
    setError(null);
    try {
      await deleteArtwork(id);
      setArtworks((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete artwork."
      );
    }
  }, []);

  const handleToggleFavorite = useCallback(async (id: string) => {
    setError(null);
    try {
      await toggleFavoriteArtwork(id);
      const refreshed = await getAllArtworks();
      setArtworks(refreshed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update favorite."
      );
    }
  }, []);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 flex flex-col gap-2 border-b border-[#D8D7D2] pb-5 sm:flex-row sm:items-baseline sm:justify-between">
        <h1 className="text-2xl font-normal tracking-[-0.02em] text-[#171717] sm:text-3xl">
          Archive
        </h1>
        {!isLoading && (
          <span className="font-mono text-xs text-[#777777]">
            {artworks.length}{" "}
            {artworks.length === 1 ? "composition" : "compositions"} preserved
          </span>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 border border-[#171717] px-4 py-3 text-xs text-[#171717]"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="py-12 font-mono text-xs text-[#777777]">
          Loading archive…
        </div>
      ) : artworks.length === 0 ? (
        <div className="py-16">
          <p className="text-lg font-normal text-[#171717]">
            Your collection begins here.
          </p>
          <p className="mt-2 text-sm text-[#777777]">
            Every day leaves a fragment.
          </p>
          <Link
            href="/"
            className="mt-8 inline-flex min-h-[40px] items-center border border-[#171717] bg-[#171717] px-5 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#F5F4F0] transition-opacity hover:opacity-85"
          >
            Start Collecting
          </Link>
        </div>
      ) : (
        <ArchiveGrid
          artworks={artworks}
          onExport={handleExport}
          onDelete={handleDelete}
          onToggleFavorite={handleToggleFavorite}
        />
      )}
    </div>
  );
}
