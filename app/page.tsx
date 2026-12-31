"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import FragmentInput from "@/components/fragments/FragmentInput";
import FragmentList from "@/components/fragments/FragmentList";
import {
  formatDisplayDate,
  getLocalDateString,
  msUntilNextMidnight,
} from "@/lib/date";
import {
  addFragment,
  deleteFragment,
  getArtworksByDate,
  getFragmentsByDate,
  updateFragment,
} from "@/lib/db";
import {
  createFragmentRecord,
  normalizeFragmentContent,
} from "@/lib/fragments";
import type { Artwork, Fragment } from "@/types";

export default function HomePage() {
  const [today, setToday] = useState<string>(() => getLocalDateString());
  const [fragments, setFragments] = useState<Fragment[]>([]);
  const [todayArtworks, setTodayArtworks] = useState<Artwork[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([getFragmentsByDate(today), getArtworksByDate(today)])
      .then(([loadedFragments, loadedArtworks]) => {
        if (cancelled) return;
        setFragments(loadedFragments);
        setTodayArtworks(loadedArtworks);
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to read local browser storage."
        );
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [today]);

  // Handle midnight date rollover cleanly so post-midnight thoughts go to the new day
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    const schedule = () => {
      timeoutId = setTimeout(() => {
        const current = getLocalDateString();
        setToday((prev) => (prev !== current ? current : prev));
        schedule();
      }, msUntilNextMidnight());
    };
    schedule();
    return () => clearTimeout(timeoutId);
  }, []);

  const handleAdd = async (rawContent: string) => {
    // Always evaluate the current local date at submission time
    const currentDate = getLocalDateString();
    const record = createFragmentRecord(rawContent, currentDate);
    if (!record) return;

    setError(null);

    if (currentDate !== today) {
      setToday(currentDate);
      setFragments([record]);
    } else {
      setFragments((prev) => [record, ...prev]);
    }

    try {
      await addFragment(record);
    } catch (err) {
      setFragments((prev) => prev.filter((item) => item.id !== record.id));
      setError(
        err instanceof Error
          ? err.message
          : "Could not save fragment to local storage."
      );
    }
  };

  const handleUpdate = async (id: string, rawContent: string) => {
    const normalized = normalizeFragmentContent(rawContent);
    if (!normalized) return;

    const previous = fragments;
    setError(null);
    setFragments((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, content: normalized, updatedAt: Date.now() }
          : item
      )
    );

    try {
      await updateFragment(id, normalized);
    } catch (err) {
      setFragments(previous);
      setError(
        err instanceof Error ? err.message : "Could not update fragment."
      );
    }
  };

  const handleDelete = async (id: string) => {
    const previous = fragments;
    setError(null);
    setFragments((prev) => prev.filter((item) => item.id !== id));

    try {
      await deleteFragment(id);
    } catch (err) {
      setFragments(previous);
      setError(
        err instanceof Error ? err.message : "Could not delete fragment."
      );
    }
  };

  const latestArtwork = todayArtworks[0] ?? null;

  return (
    <div className="mx-auto max-w-2xl">
      <section aria-labelledby="collect-heading">
        <div className="mb-8 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h1
            id="collect-heading"
            className="text-2xl font-normal tracking-[-0.02em] text-[#171717] sm:text-3xl"
          >
            Collect your thoughts.
          </h1>
          <span
            className="font-mono text-xs text-[#777777]"
            suppressHydrationWarning
          >
            {formatDisplayDate(today)}
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 border border-[#171717] px-4 py-3 text-xs leading-relaxed text-[#171717]"
          >
            <strong className="font-medium uppercase tracking-[0.06em]">
              Storage Notice —{" "}
            </strong>
            {error}
          </div>
        )}

        <FragmentInput onAdd={handleAdd} />

        <div className="mt-4">
          <FragmentList
            fragments={fragments}
            isLoading={isLoading}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-[#D8D7D2] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="font-mono text-xs text-[#777777]">
            {fragments.length}{" "}
            {fragments.length === 1 ? "fragment" : "fragments"} collected today
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm">
            {latestArtwork && (
              <Link
                href={`/artwork/${latestArtwork.id}`}
                className="text-[#777777] underline decoration-[#D8D7D2] underline-offset-4 transition-colors hover:text-[#171717] hover:decoration-[#171717]"
              >
                View today&apos;s artwork ({todayArtworks.length})
              </Link>
            )}

            {fragments.length > 0 ? (
              <Link
                href={`/artwork/${today}`}
                className="inline-flex min-h-[36px] items-center gap-2 border border-[#171717] bg-[#171717] px-4 py-1.5 text-xs font-medium uppercase tracking-[0.08em] text-[#F5F4F0] transition-opacity hover:opacity-85"
              >
                Compose Artwork
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            ) : (
              <span className="inline-flex min-h-[36px] items-center gap-2 border border-[#D8D7D2] px-4 py-1.5 text-xs font-medium uppercase tracking-[0.08em] text-[#777777]">
                Compose Artwork
              </span>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
