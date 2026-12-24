/* Monogramme JM : les lettres de Syne 700 en tracés (licence OFL), donc aucun
   chargement de police. Le favicon empile les deux lettres, voir
   scripts/generate-brand-assets.mjs. */
export const J =
  "M473-253L473-647L606-647L606-244Q606-193 587.5-147Q569-101 532.5-65.5Q496-30 442.5-10Q389 10 318 10Q263 10 211.5-4Q160-18 119-46.5Q78-75 53-118.5Q28-162 26-221L152-221Q163-164 208.5-134.5Q254-105 318-105Q373-105 407-124.5Q441-144 457-177.5Q473-211 473-253Z";
export const M =
  "M210-647L548.6-115.3L889-647L1022-647L1022 0L889 0L889-411.3L624 0L475 0L210-409.5L210 0L77 0L77-647Z";

export default function Logo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="26 -647 1639 657"
      className={`logo ${className}`.trim()}
      aria-hidden="true"
      focusable="false"
    >
      <path d={J} />
      <path d={M} transform="translate(643 0)" />
    </svg>
  );
}
