"use client";

import { useEffect, useState } from "react";
import {
  clearOverrides,
  defaultOverrides,
  effectiveProjects,
  loadOverrides,
  saveOverrides,
  sha256Hex,
  slugify,
  PIN_KEY,
  SECTION_OPTIONS,
  type AdminProject,
  type Overrides,
} from "@/lib/admin-overrides";
import {
  deleteAllCovers,
  deleteCover,
  getCoverObjectUrl,
  saveCover,
  validateCoverFile,
  MAX_COVER_LABEL,
  type CoverType,
} from "@/lib/cover-images";
import { services, testimonials } from "@/data/content";

type GitHubRepo = {
  description: string | null;
  homepage: string | null;
  html_url: string;
  language: string | null;
  name: string;
};

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white placeholder:text-[#5b6a84] focus:border-[#2563eb] focus:outline-none";
const labelCls = "mb-1.5 block text-xs font-semibold tracking-wide text-[#8b98ad] uppercase";
const btnPrimary =
  "rounded-full bg-[#2563eb] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(37,99,235,0.5)] transition hover:bg-[#1d4fd7]";
const btnGhost =
  "rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10";

const emptyProjectForm: AdminProject = {
  description: "",
  githubUrl: "",
  id: "",
  liveUrl: "",
  tag: "Project",
  tech: [],
  title: "",
};

/** Small cover preview for the admin project list. */
function CoverThumb({ p }: { p: AdminProject }) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (p.coverImageId) {
      void getCoverObjectUrl(p.coverImageId)
        .then((url) => {
          if (alive) setSrc(url);
        })
        .catch(() => {
          if (alive) setSrc(null);
        });
    } else if (p.coverUrl) {
      setSrc(p.coverUrl);
    } else if (p.svg) {
      setSrc(p.svg);
    } else {
      setSrc(null);
    }
    return () => {
      alive = false;
    };
  }, [p.coverImageId, p.coverUrl, p.svg]);
  const label = p.coverImageId
    ? "Uploaded cover"
    : p.coverUrl
      ? "Cover link"
      : p.svg
        ? "Default SVG"
        : "Initials";
  return (
    <span className="flex shrink-0 items-center gap-2">
      {src ? (
        <img
          src={src}
          alt=""
          className="h-9 w-14 rounded-md border border-white/10 bg-[#04060c] object-cover"
        />
      ) : (
        <span className="flex h-9 w-14 items-center justify-center rounded-md border border-white/10 bg-[#04060c] text-sm font-extrabold text-[#2e7fff]/80">
          {p.title
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0])
            .join("")}
        </span>
      )}
      <span className="text-xs text-[#8b98ad]">{label}</span>
    </span>
  );
}

export default function AdminPage() {
  const [status, setStatus] = useState<"loading" | "setup" | "locked" | "open">(
    "loading",
  );
  const [pin, setPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState<Overrides>(defaultOverrides());
  const [projectForm, setProjectForm] = useState<AdminProject | null>(null);
  const [techText, setTechText] = useState("");
  // Cover staged in the form (not saved until "Save project"): the file
  // itself, plus a preview URL for it / for the project's current cover.
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [coverError, setCoverError] = useState("");
  const [repos, setRepos] = useState<GitHubRepo[] | null>(null);
  const [reposLoading, setReposLoading] = useState(false);
  const [reposError, setReposError] = useState("");
  const [currentPin, setCurrentPin] = useState("");
  const [changePinNew, setChangePinNew] = useState("");

  useEffect(() => {
    setStatus(
      window.localStorage.getItem(PIN_KEY) ? "locked" : "setup",
    );
  }, []);

  const openAdmin = () => {
    setDraft(loadOverrides() ?? defaultOverrides());
    setStatus("open");
  };

  const handleSetup = async () => {
    setError("");
    if (newPin.length < 4) {
      setError("PIN must be at least 4 characters.");
      return;
    }
    if (newPin !== confirmPin) {
      setError("PINs do not match.");
      return;
    }
    window.localStorage.setItem(PIN_KEY, await sha256Hex(newPin));
    setNewPin("");
    setConfirmPin("");
    openAdmin();
  };

  const handleUnlock = async () => {
    setError("");
    const stored = window.localStorage.getItem(PIN_KEY);
    if ((await sha256Hex(pin)) === stored) {
      setPin("");
      openAdmin();
    } else {
      setError("Wrong PIN — try again.");
    }
  };

  const handleLock = () => {
    setStatus("locked");
    setMessage("");
  };

  const handleSave = () => {
    saveOverrides(draft);
    setMessage(
      "Saved in this browser. Open the home page in this same browser to see the changes.",
    );
  };

  const handleReset = () => {
    if (!window.confirm("Reset all admin changes back to the default site?")) return;
    void deleteAllCovers();
    clearOverrides();
    setDraft(defaultOverrides());
    setMessage("All admin changes cleared — the site is back to its defaults.");
  };

  const ensureProjects = (d: Overrides): AdminProject[] =>
    d.projects ?? effectiveProjects(d);

  const updateDraftProjects = (list: AdminProject[]) =>
    setDraft((d) => ({ ...d, projects: list }));

  /** Open the project form, loading the project's current cover preview. */
  const openProjectForm = (p: AdminProject | null) => {
    setProjectForm(p ? { ...p } : { ...emptyProjectForm });
    setTechText(p ? p.tech.join(", ") : "");
    setCoverFile(null);
    setCoverError("");
    if (!p) {
      setCoverPreview(null);
      return;
    }
    if (p.coverImageId) {
      setCoverPreview(null);
      void getCoverObjectUrl(p.coverImageId)
        .then((url) => setCoverPreview(url))
        .catch(() => setCoverPreview(null));
    } else if (p.coverUrl) {
      setCoverPreview(p.coverUrl);
    } else if (p.svg) {
      setCoverPreview(p.svg);
    } else {
      setCoverPreview(null);
    }
  };

  const handleCoverFile = (file: File) => {
    const problem = validateCoverFile(file);
    if (problem) {
      setCoverError(problem);
      return;
    }
    setCoverError("");
    setCoverFile(file);
    // An upload replaces any pasted cover link.
    setProjectForm((f) => (f ? { ...f, coverUrl: undefined } : f));
    setCoverPreview(URL.createObjectURL(file));
  };

  /** Remove the cover from the form (uploaded file and/or pasted link). */
  const clearCover = () => {
    setCoverFile(null);
    setCoverPreview(null);
    setCoverError("");
    setProjectForm((f) =>
      f
        ? {
            ...f,
            coverImageId: undefined,
            coverName: undefined,
            coverType: undefined,
            coverUrl: undefined,
          }
        : f,
    );
  };

  const saveProjectForm = async () => {
    if (!projectForm || !projectForm.title.trim()) {
      setError("A project needs at least a title.");
      return;
    }
    setError("");
    const tech = techText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const list = ensureProjects(draft);
    const item: AdminProject = {
      ...projectForm,
      id: projectForm.id || `custom-${Date.now()}`,
      tech,
      title: projectForm.title.trim(),
    };
    // A newly staged upload is only written to IndexedDB on Save, so
    // cancelling the form leaves no orphan cover behind.
    if (coverFile) {
      try {
        const oldId = projectForm.coverImageId;
        const saved = await saveCover(coverFile);
        item.coverImageId = saved.id;
        item.coverName = saved.name;
        item.coverType = saved.type as CoverType;
        item.coverUrl = undefined;
        if (oldId && oldId !== saved.id) void deleteCover(oldId);
      } catch (e) {
        setCoverError(e instanceof Error ? e.message : "Could not save the cover.");
        return;
      }
    }
    const next = list.some((p) => p.id === item.id)
      ? list.map((p) => (p.id === item.id ? item : p))
      : [...list, item];
    updateDraftProjects(next);
    setProjectForm(null);
    setCoverFile(null);
    setCoverPreview(null);
    setMessage(`Project “${item.title}” saved — press Save changes to apply it.`);
  };

  const loadRepos = async () => {
    setReposLoading(true);
    setReposError("");
    try {
      const res = await fetch(
        "https://api.github.com/users/Hateem-Hussain-01/repos?per_page=100&sort=updated",
      );
      if (!res.ok) throw new Error(`GitHub returned ${res.status} — try again later.`);
      const data = (await res.json()) as GitHubRepo[];
      setRepos(data);
    } catch {
      setReposError(
        "Could not reach GitHub — check your connection and try again.",
      );
    } finally {
      setReposLoading(false);
    }
  };

  const addRepoAsProject = (repo: GitHubRepo) => {
    const list = ensureProjects(draft);
    if (list.some((p) => p.githubUrl === repo.html_url)) return;
    const item: AdminProject = {
      description: repo.description ?? "",
      githubUrl: repo.html_url,
      id: `custom-${Date.now()}`,
      liveUrl: repo.homepage ?? "",
      tag: repo.language ? `${repo.language} Project` : "Project",
      tech: repo.language ? [repo.language] : [],
      title: repo.name,
    };
    updateDraftProjects([...list, item]);
    setMessage(`Added “${repo.name}” from GitHub — press Save changes to apply it.`);
  };

  const handleExport = () => {
    const localCovers = (draft.projects ?? effectiveProjects(draft)).filter(
      (p) => p.coverImageId,
    ).length;
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "portfolio-admin-overrides.json";
    a.click();
    URL.revokeObjectURL(url);
    if (localCovers > 0) {
      setMessage(
        `Exported — note: ${localCovers} uploaded cover${localCovers === 1 ? " is" : "s are"} stored in this browser only and ${localCovers === 1 ? "is" : "are"} NOT in this JSON file. After importing elsewhere, re-upload ${localCovers === 1 ? "it" : "them"}.`,
      );
    }
  };

  const handleImport = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text()) as Overrides;
      if (!parsed || parsed.version !== 1) throw new Error("bad file");
      setDraft({ ...defaultOverrides(), ...parsed });
      const importedLocalCovers = (parsed.projects ?? []).filter(
        (p) => p.coverImageId,
      ).length;
      setMessage(
        importedLocalCovers > 0
          ? `Imported — press Save changes to apply it. Note: ${importedLocalCovers} project${importedLocalCovers === 1 ? "" : "s"} had an uploaded cover, which is not in the JSON file — re-upload ${importedLocalCovers === 1 ? "it" : "them"} here or those projects will show their default artwork.`
          : "Imported — press Save changes to apply it.",
      );
    } catch {
      setError("That file is not a valid admin export.");
    }
  };

  const handleChangePin = async () => {
    setError("");
    const stored = window.localStorage.getItem(PIN_KEY);
    if ((await sha256Hex(currentPin)) !== stored) {
      setError("Current PIN is wrong.");
      return;
    }
    if (changePinNew.length < 4) {
      setError("New PIN must be at least 4 characters.");
      return;
    }
    window.localStorage.setItem(PIN_KEY, await sha256Hex(changePinNew));
    setCurrentPin("");
    setChangePinNew("");
    setMessage("PIN changed.");
  };

  const toggle = (list: string[], id: string) =>
    list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

  if (status === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#04060c] text-white">
        <p className="text-sm text-[#8b98ad]">Loading admin…</p>
      </main>
    );
  }

  if (status === "setup" || status === "locked") {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#04060c] px-6 text-white">
        <div className="w-full max-w-md rounded-[20px] border border-[rgba(96,140,255,0.14)] bg-[#0a1122] p-8">
          <h1 className="text-2xl font-bold">
            {status === "setup" ? "Set up your admin PIN" : "Admin sign in"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#8b98ad]">
            {status === "setup"
              ? "First time here — choose a PIN. It is stored only in this browser (SHA-256 hash), there is no server and no password to recover, so keep it safe."
              : "Enter your admin PIN to open the admin page."}
          </p>
          {status === "setup" ? (
            <>
              <label className={`${labelCls} mt-6`} htmlFor="new-pin">
                New PIN
              </label>
              <input
                id="new-pin"
                type="password"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                className={inputCls}
                placeholder="At least 4 characters"
              />
              <label className={`${labelCls} mt-4`} htmlFor="confirm-pin">
                Confirm PIN
              </label>
              <input
                id="confirm-pin"
                type="password"
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSetup()}
                className={inputCls}
                placeholder="Type the PIN again"
              />
              <button onClick={handleSetup} className={`${btnPrimary} mt-6 w-full`}>
                Set PIN and open admin
              </button>
            </>
          ) : (
            <>
              <label className={`${labelCls} mt-6`} htmlFor="pin">
                PIN
              </label>
              <input
                id="pin"
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleUnlock()}
                className={inputCls}
                placeholder="Your admin PIN"
              />
              <button onClick={handleUnlock} className={`${btnPrimary} mt-6 w-full`}>
                Unlock admin
              </button>
            </>
          )}
          {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
          <a href="/" className="mt-6 block text-center text-sm font-semibold text-[#2e7fff] hover:underline">
            ← Back to the portfolio
          </a>
        </div>
      </main>
    );
  }

  const projects = effectiveProjects(draft);

  return (
    <main className="min-h-screen bg-[#04060c] px-6 py-10 text-white">
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Portfolio Admin</h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#8b98ad]">
              Small changes, show / hide things, and add new projects from
              GitHub.
            </p>
          </div>
          <div className="flex gap-3">
            <a href="/" className={btnGhost}>
              View site ↗
            </a>
            <button onClick={handleLock} className={btnGhost}>
              Lock
            </button>
          </div>
        </div>

        <div className="mt-6 rounded-[20px] border border-[#2563eb]/40 bg-[#2563eb]/10 p-5 text-sm leading-relaxed text-[#c3cede]">
          <strong className="text-white">Browser-local only.</strong> Changes
          made here are saved in this browser only (localStorage, and
          uploaded cover images in this browser&apos;s IndexedDB). They show on
          this device and browser only — visitors on other devices still see
          the default site until a backend is added. Use Export to keep a copy
          of your changes (uploaded covers are not in the JSON file).
        </div>

        {message && (
          <p className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
            {message}
          </p>
        )}
        {error && (
          <p className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button onClick={handleSave} className={btnPrimary}>
            Save changes
          </button>
          <button onClick={handleReset} className={btnGhost}>
            Reset to defaults
          </button>
          <button onClick={handleExport} className={btnGhost}>
            Export JSON
          </button>
          <label className={`${btnGhost} cursor-pointer`}>
            Import JSON
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleImport(f);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {/* Sections */}
        <section className="mt-10 rounded-[20px] border border-[rgba(96,140,255,0.14)] bg-[#0a1122] p-7">
          <h2 className="text-lg font-bold">Show / hide sections</h2>
          <p className="mt-1 text-sm text-[#8b98ad]">
            Untick a section to hide it from the home page.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {SECTION_OPTIONS.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={!draft.hiddenSections.includes(s.id)}
                  onChange={() =>
                    setDraft((d) => ({
                      ...d,
                      hiddenSections: toggle(d.hiddenSections, s.id),
                    }))
                  }
                  className="h-4 w-4 accent-[#2563eb]"
                />
                {s.label}
              </label>
            ))}
          </div>
        </section>

        {/* Text */}
        <section className="mt-6 rounded-[20px] border border-[rgba(96,140,255,0.14)] bg-[#0a1122] p-7">
          <h2 className="text-lg font-bold">Text</h2>
          <label className={`${labelCls} mt-5`} htmlFor="hero-heading">
            Hero heading
          </label>
          <input
            id="hero-heading"
            value={draft.heroHeading ?? "Digital Experiences."}
            onChange={(e) => setDraft((d) => ({ ...d, heroHeading: e.target.value }))}
            className={inputCls}
          />
          <label className={`${labelCls} mt-4`} htmlFor="hero-intro">
            Hero intro
          </label>
          <textarea
            id="hero-intro"
            rows={3}
            value={
              draft.heroIntro ??
              "Software Engineer and Co-Founder & COO of CodeBettle. I build full-stack products and machine-learning systems — and teach Python to 2,500+ learners."
            }
            onChange={(e) => setDraft((d) => ({ ...d, heroIntro: e.target.value }))}
            className={inputCls}
          />
          <label className={`${labelCls} mt-4`} htmlFor="about-text">
            About paragraphs (blank line between paragraphs)
          </label>
          <textarea
            id="about-text"
            rows={5}
            value={(draft.aboutParagraphs ?? [
              "I'm a Software Engineer and Co-Founder & COO of CodeBettle, where I teach Python to 1,500+ students across 5 cohorts — and build the platform they learn on.",
              "My work lives where software engineering meets machine learning: full-stack products in Next.js and Django, and ML systems in TensorFlow and Scikit-Learn. I care about systems that hold up, and about teaching others to build them.",
            ]).join("\n\n")}
            onChange={(e) =>
              setDraft((d) => ({
                ...d,
                aboutParagraphs: e.target.value
                  .split(/\n\s*\n/)
                  .map((p) => p.trim())
                  .filter(Boolean),
              }))
            }
            className={inputCls}
          />
        </section>

        {/* Projects */}
        <section className="mt-6 rounded-[20px] border border-[rgba(96,140,255,0.14)] bg-[#0a1122] p-7">
          <h2 className="text-lg font-bold">Projects</h2>
          <p className="mt-1 text-sm text-[#8b98ad]">
            Add a new project by hand, or pull one in from your GitHub. Hide a
            project instead of deleting it if you may want it back.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              onClick={() => {
                openProjectForm(null);
              }}
              className={btnPrimary}
            >
              + Add project manually
            </button>
            <button onClick={() => void loadRepos()} className={btnGhost} disabled={reposLoading}>
              {reposLoading ? "Loading GitHub…" : "Load my GitHub repos"}
            </button>
          </div>
          {reposError && <p className="mt-3 text-sm text-red-400">{reposError}</p>}

          {repos && (
            <div className="mt-5 max-h-72 overflow-y-auto rounded-xl border border-white/10">
              {repos.map((r) => {
                const added = projects.some((p) => p.githubUrl === r.html_url);
                return (
                  <div key={r.html_url} className="flex items-center justify-between gap-4 border-b border-white/5 px-4 py-3 last:border-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{r.name}</p>
                      <p className="truncate text-xs text-[#8b98ad]">
                        {r.description ?? "No description"}{r.language ? ` · ${r.language}` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => addRepoAsProject(r)}
                      disabled={added}
                      className="shrink-0 rounded-full border border-[#2563eb]/50 bg-[#2563eb]/15 px-4 py-1.5 text-xs font-semibold text-[#7fb0ff] disabled:opacity-40"
                    >
                      {added ? "Added" : "Add"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {projectForm && (
            <div className="mt-6 rounded-xl border border-[#2563eb]/40 bg-[#2563eb]/5 p-5">
              <h3 className="text-sm font-bold">
                {projectForm.id ? "Edit project" : "New project"}
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls} htmlFor="pf-title">Title</label>
                  <input id="pf-title" value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} className={inputCls} placeholder="Project name" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="pf-tag">Tag</label>
                  <input id="pf-tag" value={projectForm.tag} onChange={(e) => setProjectForm({ ...projectForm, tag: e.target.value })} className={inputCls} placeholder="e.g. Web Platform" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls} htmlFor="pf-desc">Description</label>
                  <textarea id="pf-desc" rows={2} value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="pf-tech">Tech (comma separated)</label>
                  <input id="pf-tech" value={techText} onChange={(e) => setTechText(e.target.value)} className={inputCls} placeholder="Next.js, TypeScript" />
                </div>
                <div>
                  <label className={labelCls} htmlFor="pf-github">GitHub URL</label>
                  <input id="pf-github" value={projectForm.githubUrl} onChange={(e) => setProjectForm({ ...projectForm, githubUrl: e.target.value })} className={inputCls} placeholder="https://github.com/…" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls} htmlFor="pf-live">Live URL (optional)</label>
                  <input id="pf-live" value={projectForm.liveUrl} onChange={(e) => setProjectForm({ ...projectForm, liveUrl: e.target.value })} className={inputCls} placeholder="https://…" />
                </div>
                <div className="sm:col-span-2 rounded-xl border border-white/10 bg-white/5 p-4">
                  <span className={labelCls}>Cover — SVG or cover image</span>
                  <p className="mt-1 text-xs leading-relaxed text-[#8b98ad]">
                    Upload an SVG or an image (JPG, PNG, WebP — up to {MAX_COVER_LABEL}),
                    or paste an image URL / SVG path instead. An image fills the
                    whole card header; an SVG is shown like the default artwork.
                    Without a cover, a project shows its default SVG, or its
                    initials if it has none.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    {coverPreview ? (
                      <img
                        src={coverPreview}
                        alt="Cover preview"
                        className="h-20 w-36 rounded-lg border border-white/10 bg-[#04060c] object-cover"
                      />
                    ) : (
                      <span className="flex h-20 w-36 items-center justify-center rounded-lg border border-dashed border-white/15 text-center text-xs text-[#8b98ad]">
                        No cover — initials tile
                      </span>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <label className="cursor-pointer rounded-full border border-[#2563eb]/50 bg-[#2563eb]/15 px-4 py-2 text-xs font-semibold text-[#7fb0ff] hover:bg-[#2563eb]/25">
                        Upload file
                        <input
                          type="file"
                          accept=".svg,image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleCoverFile(f);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {(coverPreview || projectForm.coverImageId || projectForm.coverUrl) && (
                        <button type="button" onClick={clearCover} className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold hover:bg-white/10">
                          Remove cover
                        </button>
                      )}
                    </div>
                  </div>
                  {coverFile && (
                    <p className="mt-2 text-xs text-[#8b98ad]">
                      Selected: {coverFile.name} ({(coverFile.size / 1024).toFixed(0)} KB) — saved when you press “Save project”.
                    </p>
                  )}
                  {projectForm.coverImageId && !coverFile && (
                    <p className="mt-2 text-xs text-[#8b98ad]">
                      Currently: uploaded cover{projectForm.coverName ? ` “${projectForm.coverName}”` : ""} (stored in this browser only).
                    </p>
                  )}
                  <label className={`${labelCls} mt-4`} htmlFor="pf-cover-url">Or paste an image URL / SVG path</label>
                  <input
                    id="pf-cover-url"
                    value={projectForm.coverUrl ?? ""}
                    onChange={(e) => {
                      const url = e.target.value;
                      // A pasted link replaces any uploaded cover.
                      setProjectForm((f) =>
                        f
                          ? {
                              ...f,
                              coverUrl: url || undefined,
                              coverImageId: url ? undefined : f.coverImageId,
                              coverName: url ? undefined : f.coverName,
                              coverType: url ? undefined : f.coverType,
                            }
                          : f,
                      );
                      if (url) {
                        setCoverFile(null);
                        setCoverPreview(url);
                      } else if (!projectForm.coverImageId) {
                        setCoverPreview(projectForm.svg ?? null);
                      }
                    }}
                    className={inputCls}
                    placeholder="https://… or /assets/….svg"
                  />
                  {coverError && <p className="mt-2 text-sm text-red-400">{coverError}</p>}
                </div>
              </div>
              <div className="mt-4 flex gap-3">
                <button onClick={() => void saveProjectForm()} className={btnPrimary}>Save project</button>
                <button onClick={() => setProjectForm(null)} className={btnGhost}>Cancel</button>
              </div>
            </div>
          )}

          <ul className="mt-6 divide-y divide-white/5">
            {projects.map((p) => {
              const hidden = draft.hiddenProjects.includes(p.id);
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">
                      {p.title}{" "}
                      <span className="font-normal text-[#8b98ad]">· {p.tag}</span>
                      {hidden && <span className="ml-2 rounded-full bg-white/10 px-2 py-0.5 text-xs text-[#c3cede]">hidden</span>}
                    </p>
                    <p className="truncate text-xs text-[#8b98ad]">{p.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <CoverThumb p={p} />
                    <div className="flex gap-2">
                    <button
                      onClick={() => {
                        openProjectForm(p);
                      }}
                      className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold hover:bg-white/10"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          hiddenProjects: toggle(d.hiddenProjects, p.id),
                        }))
                      }
                      className="rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold hover:bg-white/10"
                    >
                      {hidden ? "Show" : "Hide"}
                    </button>
                    <button
                      onClick={() => {
                        if (!window.confirm(`Remove “${p.title}” from the portfolio?`)) return;
                        if (p.coverImageId) void deleteCover(p.coverImageId);
                        updateDraftProjects(projects.filter((x) => x.id !== p.id));
                      }}
                      className="rounded-full border border-red-500/40 bg-red-500/10 px-4 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                    >
                      Remove
                    </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Services / Testimonials visibility */}
        <section className="mt-6 rounded-[20px] border border-[rgba(96,140,255,0.14)] bg-[#0a1122] p-7">
          <h2 className="text-lg font-bold">Show / hide services &amp; testimonials</h2>
          <p className="mt-1 text-sm text-[#8b98ad]">Hide one card without removing it.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {services.map((s) => (
              <label key={s.title} className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={!draft.hiddenServices.includes(s.title)}
                  onChange={() =>
                    setDraft((d) => ({ ...d, hiddenServices: toggle(d.hiddenServices, s.title) }))
                  }
                  className="h-4 w-4 accent-[#2563eb]"
                />
                Service: {s.title}
              </label>
            ))}
            {testimonials.map((t) => (
              <label key={t.name} className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={!draft.hiddenTestimonials.includes(t.name)}
                  onChange={() =>
                    setDraft((d) => ({
                      ...d,
                      hiddenTestimonials: toggle(d.hiddenTestimonials, t.name),
                    }))
                  }
                  className="h-4 w-4 accent-[#2563eb]"
                />
                Testimonial: {t.name}
              </label>
            ))}
          </div>
        </section>

        {/* Change PIN */}
        <section className="mt-6 rounded-[20px] border border-[rgba(96,140,255,0.14)] bg-[#0a1122] p-7">
          <h2 className="text-lg font-bold">Change PIN</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelCls} htmlFor="cur-pin">Current PIN</label>
              <input id="cur-pin" type="password" value={currentPin} onChange={(e) => setCurrentPin(e.target.value)} className={inputCls} />
            </div>
            <div>
              <label className={labelCls} htmlFor="new-pin2">New PIN</label>
              <input id="new-pin2" type="password" value={changePinNew} onChange={(e) => setChangePinNew(e.target.value)} className={inputCls} />
            </div>
          </div>
          <button onClick={() => void handleChangePin()} className={`${btnGhost} mt-4`}>
            Change PIN
          </button>
        </section>

        <div className="mt-6 flex flex-wrap gap-3 pb-6">
          <button onClick={handleSave} className={btnPrimary}>
            Save changes
          </button>
          <a href="/" className={btnGhost}>
            View site ↗
          </a>
        </div>
      </div>
    </main>
  );
}
