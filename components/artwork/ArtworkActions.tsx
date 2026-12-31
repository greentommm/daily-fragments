"use client";

import { useState } from "react";
import { Bookmark, Check, Download, Star, Trash2 } from "lucide-react";
import GenerateButton from "@/components/artwork/GenerateButton";

interface ArtworkActionsProps {
  mode: "compose" | "detail";
  isGenerating?: boolean;
  isSaving?: boolean;
  isSaved?: boolean;
  isFavorite?: boolean;
  isExporting?: boolean;
  onRegenerate?: () => void;
  onSave?: () => void;
  onToggleFavorite?: () => void;
  onExportPng: () => void;
  onDelete?: () => void;
}

export default function ArtworkActions({
  mode,
  isGenerating = false,
  isSaving = false,
  isSaved = false,
  isFavorite = false,
  isExporting = false,
  onRegenerate,
  onSave,
  onToggleFavorite,
  onExportPng,
  onDelete,
}: ArtworkActionsProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      {mode === "compose" && onRegenerate && (
        <GenerateButton
          onClick={onRegenerate}
          isGenerating={isGenerating}
          label="Regenerate"
        />
      )}

      {mode === "compose" && onSave && (
        <button
          type="button"
          onClick={onSave}
          disabled={isSaving || isSaved || isGenerating}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 border border-[#171717] bg-transparent px-5 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#171717] transition-colors hover:bg-[#171717] hover:text-[#F5F4F0] disabled:cursor-not-allowed disabled:border-[#D8D7D2] disabled:text-[#777777] disabled:hover:bg-transparent"
        >
          {isSaved ? (
            <>
              <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
              Saved to Archive
            </>
          ) : (
            <>
              <Bookmark className="h-3.5 w-3.5" strokeWidth={1.5} />
              {isSaving ? "Saving…" : "Save Composition"}
            </>
          )}
        </button>
      )}

      {onToggleFavorite && (mode === "detail" || isSaved) && (
        <button
          type="button"
          onClick={onToggleFavorite}
          className={`inline-flex min-h-[40px] items-center justify-center gap-2 border px-5 py-2 text-xs font-medium uppercase tracking-[0.08em] transition-colors ${
            isFavorite
              ? "border-[#171717] bg-[#171717] text-[#F5F4F0]"
              : "border-[#D8D7D2] text-[#171717] hover:border-[#171717]"
          }`}
        >
          <Star
            className="h-3.5 w-3.5"
            strokeWidth={1.5}
            fill={isFavorite ? "currentColor" : "none"}
          />
          {isFavorite ? "Day's Favorite" : "Mark as Favorite"}
        </button>
      )}

      <button
        type="button"
        onClick={onExportPng}
        disabled={isExporting || isGenerating}
        className="inline-flex min-h-[40px] items-center justify-center gap-2 border border-[#D8D7D2] px-5 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#171717] transition-colors hover:border-[#171717] disabled:opacity-40"
      >
        <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
        {isExporting ? "Exporting…" : "Export PNG (1080×1350)"}
      </button>

      {mode === "detail" && onDelete && (
        <div className="pt-2">
          {confirmDelete ? (
            <div className="flex items-center gap-2 border border-[#171717] p-2.5">
              <span className="flex-1 font-mono text-[11px] text-[#171717]">
                Delete artwork?
              </span>
              <button
                type="button"
                onClick={onDelete}
                className="border border-[#171717] bg-[#171717] px-3 py-1 text-[11px] uppercase tracking-[0.06em] text-[#F5F4F0]"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="border border-[#D8D7D2] px-3 py-1 text-[11px] uppercase tracking-[0.06em] text-[#777777]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex min-h-[36px] w-full items-center justify-center gap-2 border border-transparent px-4 py-1.5 text-xs uppercase tracking-[0.08em] text-[#777777] transition-colors hover:border-[#D8D7D2] hover:text-[#171717]"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              Delete Artwork
            </button>
          )}
        </div>
      )}
    </div>
  );
}
