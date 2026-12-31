import {
  addFragment,
  deleteFragment,
  getFragmentsByDate,
  updateFragment,
} from "@/lib/db";
import { getLocalDateString } from "@/lib/date";
import type { Fragment } from "@/types";

export function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Normalizes fragment input by trimming leading/trailing whitespace
 * while preserving internal line breaks and exact original wording.
 */
export function normalizeFragmentContent(raw: string): string {
  return raw.replace(/\r\n/g, "\n").trim();
}

export function createFragmentRecord(
  rawContent: string,
  dateOverride?: string
): Fragment | null {
  const content = normalizeFragmentContent(rawContent);
  if (!content) {
    return null;
  }

  const now = Date.now();
  const date = dateOverride ?? getLocalDateString(new Date(now));

  return {
    id: generateId(),
    content,
    date,
    createdAt: now,
    updatedAt: now,
  };
}

export async function saveNewFragment(
  rawContent: string,
  dateOverride?: string
): Promise<Fragment | null> {
  const record = createFragmentRecord(rawContent, dateOverride);
  if (!record) return null;
  return addFragment(record);
}

export async function loadFragmentsForDate(date: string): Promise<Fragment[]> {
  return getFragmentsByDate(date);
}

export async function editFragmentContent(
  id: string,
  rawContent: string
): Promise<Fragment | null> {
  const content = normalizeFragmentContent(rawContent);
  if (!content) return null;
  return updateFragment(id, content);
}

export async function removeFragment(id: string): Promise<void> {
  return deleteFragment(id);
}
