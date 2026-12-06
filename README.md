# Hateem Portfolio v2

Muhammad Hateem Hussain — second portfolio, built as an exact copy of the
Leo Carter dark navy + electric blue one-page design, with Hateem's real
content (projects, experience, tech stack, stats) in place of the template's.

- Stack: Next.js 16 + React 19 + Tailwind CSS 4, fully static — no backend.
  All content lives in `data/content.ts`.
- Run locally: `npm install` then `npm run dev`.
- Deploy: import this repo in Vercel (Framework: Next.js) — no env vars needed.
- Admin: `/admin` — a small browser-local admin page (first-run PIN setup,
  SHA-256 hash stored in the browser only). From it you can edit the hero /
  about text, add / edit / hide projects (by hand, or pick from the public
  GitHub repos list), set a cover image or SVG for every project (upload an
  SVG / JPG / PNG up to 2 MB, or paste an image URL / SVG path), and show /
  hide sections, services and testimonials.
  Changes are stored in this browser's localStorage only (uploaded covers in
  this browser's IndexedDB) and apply to the public pages in the same browser
  — visitors on other devices still see the defaults until a backend is
  added. Uploaded covers are NOT included in the admin JSON export; re-upload
  them after importing elsewhere. No server, no invented login.

Note: the Testimonials section is a carousel of 18 REAL LinkedIn
recommendations (short verbatim excerpts) — auto-plays every 6s, 3 cards per
slide on desktop, 1 on mobile, with arrows + dots. Full texts are in
`~/workspace/your_files/linkedin-recommendations-hateem.md`. Of his 19 total
LinkedIn recommendations, 1 is not in the carousel: Muhammad Dawood Nawaz Ch
(his text is word-for-word identical to Faizan Saif's, so the quote appears
once). Noor Ul Ain Amir's text was read from LinkedIn on 24 Nov 2026 after
Eman reset his LinkedIn password himself — she is card #18. His real LinkedIn
profile slug is `hateemhussain01` (plain `/in/hateemhussain` 404s).
