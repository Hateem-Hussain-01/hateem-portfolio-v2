"use client";

/**
 * Browser-local storage for project cover images uploaded in /admin.
 *
 * Uploaded files are too big for localStorage, so their bytes live in
 * IndexedDB (same pattern as the Zass admin's PDF upload: file bytes in
 * IndexedDB, metadata in localStorage). The public pages render them via
 * an object URL. Covers are browser-local only — they show on the
 * device/browser where they were uploaded, and they are NOT included in
 * the admin JSON export.
 */

export const MAX_COVER_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_COVER_LABEL = "2 MB";

const DB_NAME = "hateem-portfolio-v2-covers";
const STORE_NAME = "covers";
const DB_VERSION = 1;

export type CoverType = "svg" | "image";

export type StoredCover = {
  blob: Blob;
  createdAt: number;
  id: string;
  name: string;
  size: number;
  type: CoverType;
};

export const ACCEPTED_COVER_TYPES = [
  "image/svg+xml",
  "image/png",
  "image/jpeg",
  "image/webp",
];

export function coverTypeForFile(file: File): CoverType | null {
  if (file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg"))
    return "svg";
  if (file.type.startsWith("image/")) return "image";
  return null;
}

export function validateCoverFile(file: File): string | null {
  if (!coverTypeForFile(file))
    return "That file is not an image — upload an SVG, PNG, JPG or WebP file.";
  if (file.size > MAX_COVER_BYTES)
    return `That file is too big (${(file.size / 1024 / 1024).toFixed(1)} MB). Covers must be ${MAX_COVER_LABEL} or smaller.`;
  return null;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_NAME)) {
        req.result.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open cover storage."));
  });
}

function tx<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, mode);
        const req = run(transaction.objectStore(STORE_NAME));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error ?? new Error("Cover storage failed."));
        transaction.oncomplete = () => db.close();
        transaction.onerror = () => db.close();
      }),
  );
}

export async function saveCover(file: File): Promise<StoredCover> {
  const problem = validateCoverFile(file);
  if (problem) throw new Error(problem);
  const type = coverTypeForFile(file) as CoverType;
  const cover: StoredCover = {
    blob: file,
    createdAt: Date.now(),
    id: `cover-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name,
    size: file.size,
    type,
  };
  await tx("readwrite", (store) => store.put(cover));
  return cover;
}

export async function getCover(id: string): Promise<StoredCover | null> {
  try {
    const cover = await tx("readonly", (store) => store.get(id));
    return (cover as StoredCover | undefined) ?? null;
  } catch {
    return null;
  }
}

export async function deleteCover(id: string): Promise<void> {
  try {
    await tx("readwrite", (store) => store.delete(id));
  } catch {
    // Best effort — a missing blob is harmless; the card falls back.
  }
}

export async function deleteAllCovers(): Promise<void> {
  try {
    await tx("readwrite", (store) => store.clear());
  } catch {
    // Best effort.
  }
}

/** Object URLs for uploaded covers, cached per id so re-renders reuse them. */
const urlCache = new Map<string, string>();

export async function getCoverObjectUrl(id: string): Promise<string> {
  const cached = urlCache.get(id);
  if (cached) return cached;
  const cover = await getCover(id);
  if (!cover) throw new Error("Cover not found in this browser.");
  const url = URL.createObjectURL(cover.blob);
  urlCache.set(id, url);
  return url;
}
