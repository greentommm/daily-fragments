"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Plus, Star } from "lucide-react";
import ArtworkActions from "@/components/artwork/ArtworkActions";
import ArtworkCanvas from "@/components/artwork/ArtworkCanvas";
import ArtworkPreview from "@/components/artwork/ArtworkPreview";
import { composeArtwork, toFragmentSnapshots } from "@/lib/artwork";
import { downloadArtworkPng } from "@/lib/canvas";
import {
  formatDisplayDate,
  formatTime,
  getLocalDateString,
  isValidDateString,
} from "@/lib/date";
import {
  deleteArtwork,
  getArtworkById,
  getArtworksByDate,
  getFragmentsByDate,
  saveArtwork,
  toggleFavoriteArtwork,
} from "@/lib/db";
import { generateSeed } from "@/lib/random";
import type { Artwork, Fragment } from "@/types";

export default function ArtworkPage() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const rawId = params?.id ?? "today";

  const isDateTarget = rawId === "today" || isValidDateString(rawId);
  const targetDate = useMemo(
    () => (rawId === "today" ? getLocalDateString() : rawId),
    [rawId]
  );

  const seedParam = searchParams.get("seed");
  const parsedSeedParam = useMemo(() => {
    if (!seedParam) return null;
    const n = Number(seedParam);
    return Number.isInteger(n) && n > 0 ? n : null;
  }, [seedParam]);

  const [mode, setMode] = useState<"compose" | "detail">(
    isDateTarget ? "compose" : "detail"
  );
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [fragments, setFragments] = useState<Fragment[]>([]);
  const [sameDayArtworks, setSameDayArtworks] = useState<Artwork[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        if (isDateTarget) {
          const [dayFragments, dayArtworks] = await Promise.all([
            getFragmentsByDate(targetDate),
            getArtworksByDate(targetDate),
          ]);
          if (cancelled) return;

          setMode("compose");
          setFragments(dayFragments);
          setSameDayArtworks(dayArtworks);
          setNotFound(false);

          if (dayFragments.length === 0) {
            setArtwork(null);
            setIsSaved(false);
            setIsLoading(false);
            return;
          }

          const seed = parsedSeedParam ?? generateSeed();
          const generated = await composeArtwork(
            targetDate,
            toFragmentSnapshots(dayFragments),
            seed
          );
          if (cancelled) return;

          setArtwork(generated);
          setIsSaved(false);
          setError(null);
          setIsLoading(false);
        } else {
          const existing = await getArtworkById(rawId);
          if (cancelled) return;

          if (!existing) {
            setNotFound(true);
            setArtwork(null);
            setIsLoading(false);
            return;
          }

          const dayArtworks = await getArtworksByDate(existing.date);
          if (cancelled) return;

          setMode("detail");
          setArtwork(existing);
          setSameDayArtworks(dayArtworks);
          setIsSaved(true);
          setNotFound(false);
          setError(null);
          setIsLoading(false);
        }
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load artwork data from local storage."
        );
        setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [isDateTarget, targetDate, rawId, parsedSeedParam]);

  const handleRegenerate = useCallback(async () => {
    if (fragments.length === 0) return;
    setIsGenerating(true);
    setError(null);
    try {
      const nextSeed = generateSeed();
      const generated = await composeArtwork(
        targetDate,
        toFragmentSnapshots(fragments),
        nextSeed
      );
      setArtwork(generated);
      setIsSaved(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate composition."
      );
    } finally {
      setIsGenerating(false);
    }
  }, [fragments, targetDate]);

  const handleSave = useCallback(async () => {
    if (!artwork || isSaved) return;
    setIsSaving(true);
    setError(null);
    try {
      const saved = await saveArtwork(artwork);
      setArtwork(saved);
      setIsSaved(true);
      setSameDayArtworks((prev) => [
        saved,
        ...prev.filter((item) => item.id !== saved.id),
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save composition."
      );
    } finally {
      setIsSaving(false);
    }
  }, [artwork, isSaved]);

  const handleToggleFavorite = useCallback(async () => {
    if (!artwork) return;
    setError(null);
    try {
      const updated = await toggleFavoriteArtwork(artwork.id);
      setArtwork(updated);
      const refreshed = await getArtworksByDate(updated.date);
      setSameDayArtworks(refreshed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update favorite status."
      );
    }
  }, [artwork]);

  const handleExportPng = useCallback(async () => {
    if (!artwork) return;
    setIsExporting(true);
    setError(null);
    try {
      await downloadArtworkPng(artwork, sameDayArtworks.length > 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to export PNG image. Please try again."
      );
    } finally {
      setIsExporting(false);
    }
  }, [artwork, sameDayArtworks.length]);

  const handleDelete = useCallback(async () => {
    if (!artwork) return;
    setError(null);
    try {
      await deleteArtwork(artwork.id);
      router.push("/archive");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete artwork."
      );
    }
  }, [artwork, router]);

  if (isLoading) {
    return (
      <div className="py-16 font-mono text-xs text-[#777777]">
        Preparing composition…
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <h1 className="text-2xl font-normal tracking-[-0.02em] text-[#171717]">
          Artwork not found.
        </h1>
        <p className="mt-3 text-sm text-[#777777]">
          This composition may have been deleted from local browser storage.
        </p>
        <div className="mt-8 flex items-center gap-6 text-xs uppercase tracking-[0.08em]">
          <Link
            href="/archive"
            className="text-[#171717] underline underline-offset-4"
          >
            Open Archive
          </Link>
          <Link
            href="/"
            className="text-[#777777] underline underline-offset-4 hover:text-[#171717]"
          >
            Return to Collect
          </Link>
        </div>
      </div>
    );
  }

  if (mode === "compose" && fragments.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <p className="font-mono text-xs text-[#777777]">
          {formatDisplayDate(targetDate)}
        </p>
        <h1 className="mt-3 text-2xl font-normal tracking-[-0.02em] text-[#171717] sm:text-3xl">
          No fragments yet.
        </h1>
        <p className="mt-3 text-sm text-[#777777]">
          Start collecting thoughts before creating an artwork.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled
            className="min-h-[40px] cursor-not-allowed border border-[#D8D7D2] px-5 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#777777]"
          >
            Generate Artwork
          </button>
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-2 border border-[#171717] bg-[#171717] px-5 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#F5F4F0] transition-opacity hover:opacity-85"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            Return to Collect
          </Link>
        </div>
      </div>
    );
  }

  if (!artwork) {
    return null;
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#D8D7D2] pb-4">
        <Link
          href={mode === "detail" ? "/archive" : "/"}
          className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.08em] text-[#777777] transition-colors hover:text-[#171717]"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          {mode === "detail" ? "Back to Archive" : "Return to Collect"}
        </Link>

        {mode === "detail" && (
          <Link
            href={`/artwork/${artwork.date}`}
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.08em] text-[#171717] underline decoration-[#D8D7D2] underline-offset-4 hover:decoration-[#171717]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            New variation for this date
          </Link>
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

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start lg:gap-14">
        <div className="flex justify-center lg:justify-start">
          <ArtworkPreview
            composition={artwork}
            date={artwork.date}
            seed={artwork.seed}
            isGenerating={isGenerating}
          />
        </div>

        <aside className="flex flex-col gap-8">
          <div className="border-t border-[#171717] pt-4">
            <h1 className="text-lg font-normal tracking-[-0.01em] text-[#171717]">
              {formatDisplayDate(artwork.date)}
            </h1>
            <dl className="mt-4 space-y-2.5 border-t border-[#D8D7D2] pt-4 font-mono text-xs">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[#777777]">Fragments</dt>
                <dd className="text-[#171717]">
                  {artwork.fragmentSnapshots.length}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[#777777]">Seed</dt>
                <dd className="text-[#171717]">{artwork.seed}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[#777777]">Ground</dt>
                <dd className="text-[#171717]">
                  {artwork.background === "#171717" ? "Dark (#171717)" : "Light (#F5F4F0)"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[#777777]">Resolution</dt>
                <dd className="text-[#171717]">
                  {artwork.width} × {artwork.height}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-[#777777]">Engine</dt>
                <dd className="text-[#171717]">v{artwork.algorithmVersion}</dd>
              </div>
            </dl>
          </div>

          <ArtworkActions
            mode={mode}
            isGenerating={isGenerating}
            isSaving={isSaving}
            isSaved={isSaved}
            isFavorite={artwork.isFavorite}
            isExporting={isExporting}
            onRegenerate={mode === "compose" ? () => void handleRegenerate() : undefined}
            onSave={mode === "compose" ? () => void handleSave() : undefined}
            onToggleFavorite={() => void handleToggleFavorite()}
            onExportPng={() => void handleExportPng()}
            onDelete={mode === "detail" ? () => void handleDelete() : undefined}
          />

          <div className="border-t border-[#D8D7D2] pt-5">
            <h2 className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#777777]">
              Preserved Fragments ({artwork.fragmentSnapshots.length})
            </h2>
            <ul className="mt-3 space-y-2.5">
              {artwork.fragmentSnapshots.map((snap, i) => (
                <li
                  key={`${snap.id}-${i}`}
                  className="border-l border-[#D8D7D2] pl-3 text-xs leading-relaxed text-[#171717] whitespace-pre-wrap break-words"
                >
                  {snap.content}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>

      {sameDayArtworks.length > 0 && (
        <section className="mt-14 border-t border-[#D8D7D2] pt-8">
          <h2 className="font-mono text-xs uppercase tracking-[0.08em] text-[#777777]">
            Saved Compositions for {formatDisplayDate(artwork.date)} ({sameDayArtworks.length})
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-5">
            {sameDayArtworks.map((savedItem) => {
              const isCurrent = savedItem.id === artwork.id;
              return (
                <Link
                  key={savedItem.id}
                  href={`/artwork/${savedItem.id}`}
                  className={`group block border p-2 transition-colors ${
                    isCurrent
                      ? "border-[#171717]"
                      : "border-[#D8D7D2] hover:border-[#171717]"
                  }`}
                >
                  <ArtworkCanvas composition={savedItem} />
                  <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-[#777777]">
                    <span>#{String(savedItem.seed).slice(0, 6)}</span>
                    <span className="inline-flex items-center gap-1">
                      {savedItem.isFavorite && (
                        <Star
                          className="h-3 w-3 text-[#171717]"
                          fill="currentColor"
                          strokeWidth={1.5}
                        />
                      )}
                      {formatTime(savedItem.createdAt)}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
