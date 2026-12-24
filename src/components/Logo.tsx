/* Le ruban JM : un seul trait, le J puis le M. Il sert partout, du menu au grand
   JM du hero. Les scripts de public/ lisent aussi ces tracés. */
export const RIBBON =
  "M10 55C10 88.3 48 88.3 48 55V12C62 12 62 56 77 56C92 56 92 12 106 12V80";
export const RIBBON_BOX = "3 5 110 82";
export const RIBBON_WIDTH = 12;

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox={RIBBON_BOX}
      className={`logo ${className}`.trim()}
      strokeWidth={RIBBON_WIDTH}
      aria-hidden="true"
      focusable="false"
    >
      {/* Au survol, le second se retrace sur le premier. */}
      <path className="logo-under" d={RIBBON} />
      <path pathLength="1" d={RIBBON} />
    </svg>
  );
}
