"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { formatTime } from "@/lib/date";
import type { Fragment } from "@/types";

interface FragmentItemProps {
  fragment: Fragment;
  index: number;
  onUpdate: (id: string, content: string) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
}

export default function FragmentItem({
  fragment,
  index,
  onUpdate,
  onDelete,
}: FragmentItemProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(fragment.content);
  const [isDeleting, setIsDeleting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      const el = textareaRef.current;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
    }
  }, [isEditing]);

  const handleSave = async () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (trimmed === fragment.content) {
      setIsEditing(false);
      return;
    }
    setIsEditing(false);
    await onUpdate(fragment.id, draft);
  };

  const handleCancel = () => {
    setDraft(fragment.content);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Escape") {
      e.preventDefault();
      handleCancel();
    } else if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSave();
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    await onDelete(fragment.id);
  };

  const paddedNumber = String(index).padStart(2, "0");

  return (
    <li
      className={`border-b border-[#D8D7D2] py-5 transition-opacity ${
        isDeleting ? "opacity-40" : "opacity-100"
      }`}
    >
      <div className="flex items-start gap-4 sm:gap-6">
        <div className="flex shrink-0 flex-col pt-0.5 font-mono text-[11px] leading-5 text-[#777777]">
          <span>{paddedNumber}</span>
          <time dateTime={new Date(fragment.createdAt).toISOString()}>
            {formatTime(fragment.createdAt)}
          </time>
        </div>

        <div className="min-w-0 flex-1">
          {isEditing ? (
            <div>
              <textarea
                ref={textareaRef}
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = `${Math.min(e.target.scrollHeight, 320)}px`;
                }}
                onKeyDown={handleKeyDown}
                autoCorrect="off"
                spellCheck={false}
                rows={2}
                className="w-full resize-none border border-[#171717] bg-[#F5F4F0] p-2.5 text-base leading-relaxed text-[#171717] focus:outline-none"
              />
              <div className="mt-2.5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={draft.trim().length === 0}
                  className="inline-flex min-h-[32px] items-center gap-1.5 border border-[#171717] bg-[#171717] px-3 py-1 text-xs uppercase tracking-[0.06em] text-[#F5F4F0] disabled:opacity-40"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Save
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="inline-flex min-h-[32px] items-center gap-1.5 border border-[#D8D7D2] px-3 py-1 text-xs uppercase tracking-[0.06em] text-[#777777] hover:border-[#171717] hover:text-[#171717]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-[#171717]">
              {fragment.content}
            </p>
          )}
        </div>

        {!isEditing && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setDraft(fragment.content);
                setIsEditing(true);
              }}
              aria-label="Edit fragment"
              className="flex h-8 w-8 items-center justify-center text-[#777777] transition-colors hover:text-[#171717]"
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => void handleDelete()}
              disabled={isDeleting}
              aria-label="Delete fragment"
              className="flex h-8 w-8 items-center justify-center text-[#777777] transition-colors hover:text-[#171717] disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
