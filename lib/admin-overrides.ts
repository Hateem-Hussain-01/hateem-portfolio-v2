"use client";

import { useEffect, useState } from "react";
import { projects as defaultProjects } from "@/data/content";

/**
 * Browser-local admin overrides for hateem-portfolio-v2.
 *
 * Everything lives in this browser's localStorage — there is no backend.
 * The public pages read the same key and apply the overrides after mount,
 * so edits only show on the device / browser where they were made.
 */

export const STORAGE_KEY = "hateem-portfolio-v2-admin-v1";
export const PIN_KEY = "hateem-portfolio-v2-admin-pin-v1";
export const OVERRIDES_EVENT = "portfolio-overrides-changed";

export type AdminProject = {
  /** Uploaded cover image stored in IndexedDB (see lib/cover-images.ts). */
  coverImageId?: string;
  coverName?: string;
  coverType?: "svg" | "image";
  /** Pasted cover URL (https://… or a site path like /assets/….svg). */
  coverUrl?: string;
  description: string;
  githubUrl: string;
  id: string;
  liveUrl: string;
  /** Default SVG artwork path (site asset), used when no cover is set. */
  svg?: string;
  tag: string;
  tech: string[];
  title: string;
};

export type Overrides = {
  aboutParagraphs?: string[];
  heroHeading?: string;
  heroIntro?: string;
  hiddenProjects: string[];
  hiddenSections: string[];
  hiddenServices: string[];
  hiddenTestimonials: string[];
  projects?: AdminProject[];
  version: 1;
};

export const SECTION_OPTIONS: { id: string; label: string }[] = [
  { id: "hero", label: "Hero (top intro)" },
  { id: "trusted", label: "Trusted By strip" },
  { id: "projects", label: "Recent Projects" },
  { id: "services", label: "Services" },
  { id: "stats", label: "Stats strip" },
  { id: "process", label: "Process" },
  { id: "about", label: "About Me" },
  { id: "testimonials", label: "Testimonials" },
  { id: "faq", label: "FAQ" },
  { id: "contact", label: "Contact banner" },
  { id: "footer", label: "Footer" },
];

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 60);
}

export function defaultOverrides(): Overrides {
  return {
    hiddenProjects: [],
    hiddenSections: [],
    hiddenServices: [],
    hiddenTestimonials: [],
    version: 1,
  };
}

export function loadOverrides(): Overrides | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Overrides;
    if (!parsed || parsed.version !== 1) return null;
    return {
      ...defaultOverrides(),
      ...parsed,
      hiddenProjects: parsed.hiddenProjects ?? [],
      hiddenSections: parsed.hiddenSections ?? [],
      hiddenServices: parsed.hiddenServices ?? [],
      hiddenTestimonials: parsed.hiddenTestimonials ?? [],
    };
  } catch {
    return null;
  }
}

export function saveOverrides(overrides: Overrides): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  window.dispatchEvent(new Event(OVERRIDES_EVENT));
}

export function clearOverrides(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(OVERRIDES_EVENT));
}

export function useOverrides(): Overrides | null {
  const [overrides, setOverrides] = useState<Overrides | null>(null);
  useEffect(() => {
    const read = () => setOverrides(loadOverrides());
    read();
    window.addEventListener(OVERRIDES_EVENT, read);
    window.addEventListener("storage", read);
    return () => {
      window.removeEventListener(OVERRIDES_EVENT, read);
      window.removeEventListener("storage", read);
    };
  }, []);
  return overrides;
}

/** Projects with admin overrides applied (admin list replaces the defaults). */
export function effectiveProjects(overrides: Overrides | null): AdminProject[] {
  if (overrides?.projects) return overrides.projects;
  return defaultProjects.map((p) => ({
    description: p.description,
    githubUrl: p.githubUrl,
    id: slugify(p.title),
    liveUrl: p.liveUrl,
    svg: p.svg,
    tag: p.tag,
    tech: [...p.tech],
    title: p.title,
  }));
}

export function isHidden(
  overrides: Overrides | null,
  sectionId: string,
): boolean {
  return overrides?.hiddenSections.includes(sectionId) ?? false;
}

export async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
