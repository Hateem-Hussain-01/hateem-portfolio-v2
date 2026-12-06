/**
 * Clear, consistent separation between sections, in the site's own
 * dark-navy + electric-blue language: a thin blue gradient rule with a
 * small glowing diamond at its centre. No section content changes.
 */
export default function SectionDivider() {
  return (
    <div aria-hidden="true" className="mx-auto max-w-6xl px-6">
      <div className="flex items-center gap-4 py-2">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#2563eb]/70 to-transparent" />
        <span className="h-2 w-2 shrink-0 rotate-45 bg-[#2e7fff] shadow-[0_0_12px_rgba(46,127,255,0.9)]" />
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#2563eb]/70 to-transparent" />
      </div>
    </div>
  );
}
