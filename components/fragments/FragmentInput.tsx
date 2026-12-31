"use client";

import { useRef, useState } from "react";

interface FragmentInputProps {
  onAdd: (content: string) => Promise<void> | void;
  disabled?: boolean;
}

export default function FragmentInput({
  onAdd,
  disabled = false,
}: FragmentInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const canSubmit = !disabled && value.trim().length > 0;

  const submit = async () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;

    const toSubmit = value;
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    await onAdd(toSubmit);
    textareaRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Respect IME composition (e.g. Japanese kana-kanji conversion)
    if (e.nativeEvent.isComposing || e.keyCode === 229) {
      return;
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submit();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    const el = e.target;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 280)}px`;
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="border-t border-b border-[#171717] py-4"
    >
      <label htmlFor="fragment-input" className="sr-only">
        Write a fragment
      </label>
      <textarea
        ref={textareaRef}
        id="fragment-input"
        rows={3}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder="Write something…"
        autoCorrect="off"
        spellCheck={false}
        className="w-full resize-none bg-transparent text-base leading-relaxed text-[#171717] placeholder:text-[#777777] focus:outline-none sm:text-lg"
      />
      <div className="mt-3 flex items-center justify-between gap-4 border-t border-[#D8D7D2] pt-3">
        <span className="font-mono text-[11px] text-[#777777]">
          Enter to add · Shift + Enter for new line
        </span>
        <button
          type="submit"
          disabled={!canSubmit}
          className="min-h-[36px] border border-[#171717] bg-[#171717] px-5 py-1.5 text-xs font-medium tracking-[0.08em] uppercase text-[#F5F4F0] transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:border-[#D8D7D2] disabled:bg-transparent disabled:text-[#777777]"
        >
          Add
        </button>
      </div>
    </form>
  );
}
