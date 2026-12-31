"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  formatDisplayDate,
  getLocalDateString,
  msUntilNextMidnight,
} from "@/lib/date";

export default function Navigation() {
  const pathname = usePathname();
  const [today, setToday] = useState<string>("");

  useEffect(() => {
    const syncDate = () => {
      setToday(getLocalDateString());
    };
    syncDate();

    let timeoutId: ReturnType<typeof setTimeout>;
    const scheduleNextRollover = () => {
      timeoutId = setTimeout(() => {
        syncDate();
        scheduleNextRollover();
      }, msUntilNextMidnight());
    };
    scheduleNextRollover();

    return () => clearTimeout(timeoutId);
  }, []);

  const isCollect = pathname === "/";
  const isArtwork = pathname.startsWith("/artwork");
  const isArchive = pathname.startsWith("/archive");
  const artworkHref = today ? `/artwork/${today}` : "/artwork/today";

  return (
    <header className="border-b border-[#D8D7D2] py-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-baseline sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <Link
            href="/"
            className="text-sm font-medium tracking-[0.06em] uppercase text-[#171717] transition-opacity hover:opacity-70"
          >
            Daily Fragments
          </Link>
          <span
            className="font-mono text-xs text-[#777777]"
            suppressHydrationWarning
          >
            {today ? formatDisplayDate(today) : ""}
          </span>
        </div>

        <nav aria-label="Primary" className="flex items-center gap-6 text-sm">
          <Link
            href="/"
            className={`pb-0.5 transition-colors ${
              isCollect
                ? "border-b border-[#171717] text-[#171717]"
                : "text-[#777777] hover:text-[#171717]"
            }`}
          >
            Collect
          </Link>
          <Link
            href={artworkHref}
            className={`pb-0.5 transition-colors ${
              isArtwork
                ? "border-b border-[#171717] text-[#171717]"
                : "text-[#777777] hover:text-[#171717]"
            }`}
          >
            Artwork
          </Link>
          <Link
            href="/archive"
            className={`pb-0.5 transition-colors ${
              isArchive
                ? "border-b border-[#171717] text-[#171717]"
                : "text-[#777777] hover:text-[#171717]"
            }`}
          >
            Archive
          </Link>
        </nav>
      </div>
    </header>
  );
}
