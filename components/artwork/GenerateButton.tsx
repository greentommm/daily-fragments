"use client";

import { RefreshCw } from "lucide-react";

interface GenerateButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isGenerating?: boolean;
  label?: string;
}

export default function GenerateButton({
  onClick,
  disabled = false,
  isGenerating = false,
  label = "Regenerate",
}: GenerateButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isGenerating}
      className="inline-flex min-h-[40px] items-center justify-center gap-2 border border-[#171717] bg-[#171717] px-5 py-2 text-xs font-medium uppercase tracking-[0.08em] text-[#F5F4F0] transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:border-[#D8D7D2] disabled:bg-transparent disabled:text-[#777777]"
    >
      <RefreshCw
        className={`h-3.5 w-3.5 ${isGenerating ? "animate-spin" : ""}`}
        strokeWidth={1.5}
      />
      {isGenerating ? "Composing…" : label}
    </button>
  );
}
