import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Artwork, Fragment } from "@/types";

const DB_NAME = "daily-fragments-db";
const DB_VERSION = 1;

interface DailyFragmentsDB extends DBSchema {
  fragments: {
    key: string;
    value: Fragment;
    indexes: {
      date: string;
      createdAt: number;
    };
  };
  artworks: {
    key: string;
    value: Artwork;
    indexes: {
      date: string;
      createdAt: number;
      isFavorite: number;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<DailyFragmentsDB>> | null = null;

export class DatabaseError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = "DatabaseError";
  }
}

export function getDB(): Promise<IDBPDatabase<DailyFragmentsDB>> {
  if (typeof window === "undefined" || !("indexedDB" in window)) {
    return Promise.reject(
      new DatabaseError(
        "Local browser storage (IndexedDB) is not available in this environment."
      )
    );
  }

  if (!dbPromise) {
    dbPromise = openDB<DailyFragmentsDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("fragments")) {
          const fragmentStore = db.createObjectStore("fragments", {
            keyPath: "id",
          });
          fragmentStore.createIndex("date", "date", { unique: false });
          fragmentStore.createIndex("createdAt", "createdAt", { unique: false });
        }

        if (!db.objectStoreNames.contains("artworks")) {
          const artworkStore = db.createObjectStore("artworks", {
            keyPath: "id",
          });
          artworkStore.createIndex("date", "date", { unique: false });
          artworkStore.createIndex("createdAt", "createdAt", { unique: false });
          artworkStore.createIndex("isFavorite", "isFavorite", { unique: false });
        }
      },
      blocked() {
        console.warn("Daily Fragments database upgrade is blocked by another tab.");
      },
    }).catch((err) => {
      dbPromise = null;
      throw new DatabaseError(
        "Unable to open local storage. Check that cookies/storage are enabled in your browser.",
        err
      );
    });
  }

  return dbPromise;
}

export async function addFragment(fragment: Fragment): Promise<Fragment> {
  try {
    const db = await getDB();
    await db.put("fragments", fragment);
    return fragment;
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to save fragment to local storage.", err);
  }
}

export async function getFragmentsByDate(date: string): Promise<Fragment[]> {
  try {
    const db = await getDB();
    const fragments = await db.getAllFromIndex("fragments", "date", date);
    return fragments.sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to load fragments for this date.", err);
  }
}

export async function getAllFragmentDates(): Promise<string[]> {
  try {
    const db = await getDB();
    const all = await db.getAll("fragments");
    const uniqueDates = new Set(all.map((f) => f.date));
    return Array.from(uniqueDates).sort((a, b) => b.localeCompare(a));
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to load fragment dates.", err);
  }
}

export async function updateFragment(
  id: string,
  content: string
): Promise<Fragment> {
  try {
    const db = await getDB();
    const existing = await db.get("fragments", id);
    if (!existing) {
      throw new DatabaseError("Fragment not found.");
    }
    const updated: Fragment = {
      ...existing,
      content,
      updatedAt: Date.now(),
    };
    await db.put("fragments", updated);
    return updated;
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to update fragment.", err);
  }
}

export async function deleteFragment(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete("fragments", id);
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to delete fragment.", err);
  }
}

export async function saveArtwork(artwork: Artwork): Promise<Artwork> {
  try {
    const db = await getDB();
    await db.put("artworks", artwork);
    return artwork;
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to save artwork to local storage.", err);
  }
}

export async function getArtworkById(id: string): Promise<Artwork | undefined> {
  try {
    const db = await getDB();
    return await db.get("artworks", id);
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to load artwork.", err);
  }
}

export async function getArtworksByDate(date: string): Promise<Artwork[]> {
  try {
    const db = await getDB();
    const artworks = await db.getAllFromIndex("artworks", "date", date);
    return artworks.sort((a, b) => b.createdAt - a.createdAt);
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to load artworks for this date.", err);
  }
}

export async function getAllArtworks(): Promise<Artwork[]> {
  try {
    const db = await getDB();
    const artworks = await db.getAll("artworks");
    return artworks.sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.createdAt - a.createdAt;
    });
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to load archive.", err);
  }
}

export async function deleteArtwork(id: string): Promise<void> {
  try {
    const db = await getDB();
    await db.delete("artworks", id);
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to delete artwork.", err);
  }
}

/**
 * Marks one artwork as the favorite for its date (clearing any previous favorite
 * for that same date), or unmarks it if already favorite.
 */
export async function toggleFavoriteArtwork(id: string): Promise<Artwork> {
  try {
    const db = await getDB();
    const tx = db.transaction("artworks", "readwrite");
    const store = tx.objectStore("artworks");
    const target = await store.get(id);
    if (!target) {
      throw new DatabaseError("Artwork not found.");
    }

    const nextFavorite = !target.isFavorite;
    const sameDay = await store.index("date").getAll(target.date);

    for (const item of sameDay) {
      if (item.id === id) {
        await store.put({ ...item, isFavorite: nextFavorite });
      } else if (nextFavorite && item.isFavorite) {
        await store.put({ ...item, isFavorite: false });
      }
    }

    await tx.done;
    return { ...target, isFavorite: nextFavorite };
  } catch (err) {
    if (err instanceof DatabaseError) throw err;
    throw new DatabaseError("Failed to update favorite status.", err);
  }
}
