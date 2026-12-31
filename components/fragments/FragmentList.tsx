"use client";

import FragmentItem from "@/components/fragments/FragmentItem";
import type { Fragment } from "@/types";

interface FragmentListProps {
  fragments: Fragment[];
  isLoading: boolean;
  onUpdate: (id: string, content: string) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
}

export default function FragmentList({
  fragments,
  isLoading,
  onUpdate,
  onDelete,
}: FragmentListProps) {
  if (isLoading) {
    return (
      <div className="py-12 font-mono text-xs text-[#777777]">
        Loading fragments…
      </div>
    );
  }

  if (fragments.length === 0) {
    return (
      <div className="py-14 text-sm text-[#777777]">
        <p>No fragments collected today.</p>
        <p className="mt-1">Write a line above to begin the day.</p>
      </div>
    );
  }

  return (
    <ol className="divide-y-0">
      {fragments.map((fragment, idx) => (
        <FragmentItem
          key={fragment.id}
          fragment={fragment}
          index={fragments.length - idx}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      ))}
    </ol>
  );
}
