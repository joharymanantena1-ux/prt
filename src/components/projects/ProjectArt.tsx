import { useId, type ReactNode } from "react";
import type { Lang } from "@/i18n/routes";
import type { Project } from "@/data/projects";
import { CROP, PLANES, shotPath } from "@/components/projects/shots";
import beautybay from "@/assets/logos/beautybay.png";
import konecta from "@/assets/logos/konecta.png";

/**
 * Illustrations des trois projets, dans la palette du site : un écran clair et,
 * devant lui, un téléphone ou une feuille. Deux plans séparés, pour qu'ils
 * bougent à des vitesses différentes. Ce ne sont pas des captures : aucun
 * chiffre, aucune donnée, et la mention « Illustration » est toujours à côté.
 *
 * Un dessin a un fond, qui ne bouge jamais, et des détails posés par-dessus
 * (`details`), les seuls à s'animer (index.css).
 */

const Bar = ({
  x,
  y,
  w,
  h = 6,
  k = "a-soft",
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  k?: string;
}) => <rect className={k} x={x} y={y} width={w} height={h} rx={h / 2} />;

const Word = ({
  x,
  y,
  size = 11,
  k = "",
  anchor,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  k?: string;
  anchor?: "middle" | "end";
  children: ReactNode;
}) => (
  <text
    className={`a-word ${k}`.trim()}
    x={x}
    y={y}
    fontSize={size}
    textAnchor={anchor}
  >
    {children}
  </text>
);

/** Un écran ou un téléphone : il sort du bas de la carte. */
function Device({
  id,
  x,
  y,
  w,
  r,
  k,
  children,
}: {
  id: string;
  x: number;
  y: number;
  w: number;
  r: number;
  k: string;
  children: ReactNode;
}) {
  const box = { x, y, width: w, height: 440 - y, rx: r };
  return (
    <>
      <clipPath id={id}>
        <rect {...box} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect className={k} {...box} />
        {children}
      </g>
    </>
  );
}
const Screen = ({ id, children }: { id: string; children: ReactNode }) => (
  <Device id={`${id}-s`} x={40} y={36} w={476} r={10} k="a-paper">
    <rect className="a-tint" x="40" y="36" width="476" height="22" />
    {[54, 66, 78].map((x) => (
      <circle key={x} className="a-soft" cx={x} cy="47" r="3" />
    ))}
    {children}
  </Device>
);
const Phone = ({ id, children }: { id: string; children: ReactNode }) => (
  <>
    <rect className="a-case" x="448" y="82" width="152" height="360" rx="24" />
    <Device id={`${id}-p`} x={454} y={88} w={140} r={18} k="a-bg">
      <rect className="a-case" x="506" y="95" width="36" height="6" rx="3" />
      {children}
    </Device>
  </>
);

/** Le vrai logo, découpé dans un aplat de la palette. */
function Mark({
  id,
  href,
  x,
  y,
  w,
  k,
}: {
  id: string;
  href: string;
  x: number;
  y: number;
  w: number;
  k: string;
}) {
  const box = { x, y, width: w, height: w / 3 };
  return (
    <>
      <mask
        id={id}
        maskUnits="userSpaceOnUse"
        {...box}
        style={{ maskType: "alpha" }}
      >
        <image href={href} {...box} />
      </mask>
      <rect className={k} {...box} mask={`url(#${id})`} />
    </>
  );
}

/* Produits, posés sur leur base : 0,0 est le milieu du bas. */
const LIPSTICK = (
  <>
    <rect className="a-bg" x="-12" y="-30" width="24" height="30" rx="2" />
    <rect className="a-soft" x="-9" y="-42" width="18" height="12" />
    <path className="a-hi" d="M-7-42V-60L7-70V-42Z" />
  </>
);
const ROUGE = (
  <>
    <rect className="a-bg" x="-12" y="-30" width="24" height="30" rx="2" />
    <rect className="a-soft" x="-9" y="-42" width="18" height="12" />
    <path className="a-leaf" d="M-7-42V-60L7-70V-42Z" />
  </>
);
const SERUM = (
  <>
    <rect className="a-leaf" x="-17" y="-44" width="34" height="44" rx="5" />
    <rect className="a-paper" x="-11" y="-31" width="22" height="18" rx="1" />
    <path className="a-ink" d="M-7-25H7M-7-19H3" />
    <rect className="a-bg" x="-8" y="-54" width="16" height="10" rx="1" />
    <path className="a-bg" d="M-5-54V-64a5 6 0 0 1 10 0V-54Z" />
  </>
);
const CREAM = (
  <>
    <path
      className="a-paper"
      d="M-28-27H28V-6a6 6 0 0 1-6 6H-22a6 6 0 0 1-6-6Z"
    />
    <path className="a-ink" d="M-13-15H13M-8-9H8" />
    <rect className="a-bg" x="-30" y="-42" width="60" height="15" rx="3" />
  </>
);
const TUBE = (
  <>
    <path className="a-leaf" d="M-19-70H19L13-14H-13Z" />
    <path className="a-ink is-light" d="M-9-52H9M-7-44H7" />
    <rect className="a-bg" x="-12" y="-14" width="24" height="14" rx="2" />
  </>
);
const PALETTE = (
  <>
    <rect className="a-bg" x="-40" y="-52" width="80" height="52" rx="5" />
    {["a-paper", "a-soft", "a-leaf", "a-tint", "a-mid", "a-paper"].map(
      (k, i) => (
        <circle
          key={i}
          className={k}
          cx={-24 + (i % 3) * 24}
          cy={i < 3 ? -37 : -15}
          r="9"
        />
      ),
    )}
  </>
);
const BRUSH = (
  <g transform="rotate(24 0 -34)">
    <path className="a-bg" d="M-4 2L-6-30H6L4 2Z" />
    <rect className="a-soft" x="-7" y="-42" width="14" height="13" />
    <path className="a-leaf" d="M-7-42C-15-58-8-72 0-76 8-72 15-58 7-42Z" />
  </g>
);

const SHOP = {
  fr: {
    nav: ["Teint", "Lèvres", "Yeux", "Soin"],
    items: ["Sérum", "Palette", "Crème", "Pinceau", "Fluide", "Rouge à lèvres"],
    hero: "Rouge à lèvres",
    add: "Ajouter au panier",
  },
  en: {
    nav: ["Face", "Lips", "Eyes", "Skin"],
    items: ["Serum", "Palette", "Cream", "Brush", "Fluid", "Lipstick"],
    hero: "Lipstick",
    add: "Add to bag",
  },
};

/* BeautyBay : la boutique sur le web et la fiche produit dans l'application. */
const beauty = {
  back: (id: string, lang: Lang) => (
    <Screen id={id}>
      <Mark id={`${id}-m`} href={beautybay} x={20} y={64} w={96} k="a-bg" />
      {SHOP[lang].nav.map((word, i) => (
        <Word key={word} x={196 + i * 58} y={84}>
          {word}
        </Word>
      ))}
      <path className="a-hair" d="M40 104H516" />
      {[SERUM, PALETTE, CREAM, BRUSH, TUBE, ROUGE].map((product, i) => {
        const x = 58 + (i % 3) * 132;
        const y = 118 + Math.floor(i / 3) * 154;
        return (
          <g key={i}>
            <rect
              className="a-tint"
              x={x}
              y={y}
              width="120"
              height="112"
              rx="4"
            />
            <g transform={`translate(${x + 60} ${y + 94})`}>{product}</g>
            <Word x={x} y={y + 128}>
              {SHOP[lang].items[i]}
            </Word>
            <path
              className="a-plus"
              d={`M${x + 114} ${y + 120}v9M${x + 109.5} ${y + 124.5}h9`}
            />
          </g>
        );
      })}
    </Screen>
  ),
  front: (id: string, lang: Lang) => (
    <Phone id={id}>
      <Mark
        id={`${id}-n`}
        href={beautybay}
        x={490}
        y={106}
        w={68}
        k="a-paper"
      />
      <rect
        className="a-leaf"
        x="466"
        y="136"
        width="116"
        height="136"
        rx="8"
      />
      <circle className="a-mid" cx="524" cy="204" r="48" />
      <Word x={466} y={293} size={12} k="is-light">
        {SHOP[lang].hero}
      </Word>
      {["a-paper", "a-soft", "a-leaf", "a-case"].map((k, i) => (
        <g key={k}>
          <circle className={k} cx={474 + i * 24} cy="311" r="8" />
          {!i && <circle className="a-ring" cx="474" cy="311" r="11" />}
        </g>
      ))}
      <Bar x={466} y={378} w={92} k="a-leaf" />
      <Bar x={466} y={391} w={64} k="a-leaf" />
    </Phone>
  ),
  details: {
    front: (lang: Lang) => (
      <>
        <g transform="translate(524 254) scale(1.45)">
          <g className="a-lift">{LIPSTICK}</g>
        </g>
        <g className="a-press">
          <rect
            className="a-paper"
            x="466"
            y="332"
            width="116"
            height="30"
            rx="4"
          />
          <Word x={524} y={351} size={11} anchor="middle">
            {SHOP[lang].add}
          </Word>
        </g>
      </>
    ),
  },
};

const SCHOOL = {
  fr: {
    menu: ["Notes", "Bulletins", "Factures", "Écoles"],
    school: "École",
    subjects: ["Maths", "Français", "Sciences"],
    card: "Bulletin",
    lines: ["Maths", "Français", "Sciences", "Histoire", "Anglais"],
    sent: "Bulletin envoyé par SMS",
    by: "Workflow n8n",
  },
  en: {
    menu: ["Grades", "Reports", "Invoices", "Schools"],
    school: "School",
    subjects: ["Maths", "French", "Science"],
    card: "Report card",
    lines: ["Maths", "French", "Science", "History", "English"],
    sent: "Report card sent by SMS",
    by: "n8n workflow",
  },
};
const LEVELS = [
  [0.82, 0.6, 0.72],
  [0.55, 0.88, 0.64],
  [0.7, 0.52, 0.92],
  [0.9, 0.74, 0.58],
  [0.62, 0.8, 0.76],
  [0.76, 0.66, 0.84],
];

/* Levitation : les notes et le bulletin. Il se signe, puis le SMS part. */
const edu = {
  back: (id: string, lang: Lang) => {
    const t = SCHOOL[lang];
    return (
      <Screen id={id}>
        <rect className="a-bg" x="40" y="58" width="104" height="390" />
        <rect className="a-leaf" x="50" y="82" width="84" height="26" rx="4" />
        {t.menu.map((word, i) => (
          <g key={word}>
            <rect
              className={i ? "a-leaf" : "a-paper"}
              x="58"
              y={91 + i * 32}
              width="8"
              height="8"
              rx="2"
            />
            <Word x={74} y={99 + i * 32} k={i ? "is-quiet" : "is-light"}>
              {word}
            </Word>
          </g>
        ))}
        <Word x={164} y={93} size={18} k="is-title">
          {t.menu[0]}
        </Word>
        <rect className="a-tint" x="330" y="76" width="92" height="24" rx="4" />
        <Word x={341} y={92}>
          {t.school}
        </Word>
        <path className="a-ink" d="M402 86l4 4 4-4" />
        {t.subjects.map((word, i) => (
          <Word key={word} x={262 + i * 78} y={128} k="is-soft">
            {word}
          </Word>
        ))}
        {LEVELS.map((row, r) => {
          const y = 140 + r * 45;
          return (
            <g key={r}>
              <path className="a-hair" d={`M164 ${y}H498`} />
              <circle className="a-tint" cx="176" cy={y + 22} r="12" />
              <circle className="a-soft" cx="176" cy={y + 19} r="4" />
              <path className="a-soft" d={`M168 ${y + 30}a8 7 0 0 1 16 0Z`} />
              <Bar x={196} y={y + 19} w={[46, 38, 50, 34, 44, 40][r]} />
              {row.map((_, c) => (
                <Bar
                  key={c}
                  x={262 + c * 78}
                  y={y + 17}
                  w={58}
                  h={10}
                  k="a-tint"
                />
              ))}
            </g>
          );
        })}
        {t.subjects.map((word, c) => (
          <g key={word}>
            {LEVELS.map((row, r) => (
              <Bar
                key={r}
                x={262 + c * 78}
                y={157 + r * 45}
                w={58 * row[c]}
                h={10}
                k="a-leaf"
              />
            ))}
          </g>
        ))}
      </Screen>
    );
  },
  front: (id: string, lang: Lang) => {
    const t = SCHOOL[lang];
    return (
      <>
        <Device id={`${id}-f`} x={446} y={132} w={150} r={6} k="a-bg">
          <rect className="a-leaf" x="446" y="132" width="150" height="8" />
          <Word x={462} y={170} size={16} k="is-title is-light">
            {t.card}
          </Word>
          <Bar x={462} y={182} w={58} k="a-leaf" />
          {t.lines.map((word, i) => (
            <g key={word}>
              <path className="a-hair is-dark" d={`M462 ${206 + i * 32}H580`} />
              <Word x={462} y={226 + i * 32} k="is-quiet">
                {word}
              </Word>
              <Bar x={526} y={218 + i * 32} w={54} h={8} k="a-mid" />
            </g>
          ))}
          {[44, 32, 39, 47, 35].map((w, i) => (
            <Bar key={i} x={526} y={218 + i * 32} w={w} h={8} k="a-paper" />
          ))}
        </Device>
      </>
    );
  },
  details: {
    front: (lang: Lang) => {
      const t = SCHOOL[lang];
      return (
        <>
          <path
            className="a-sign"
            d="M520 394c8-16 14-14 12-4s10 2 14-6 8 8 20-2"
            pathLength={1}
          />
          <g className="art-note">
            <rect
              className="a-case"
              x="372"
              y="14"
              width="240"
              height="54"
              rx="27"
            />
            <rect
              className="a-bg"
              x="374"
              y="16"
              width="236"
              height="50"
              rx="25"
            />
            <circle className="a-hi" cx="400" cy="41" r="15" />
            <path className="a-tick" d="M393 41l5 5 9-10" />
            <Word x={424} y={38} size={12.5} k="is-light">
              {t.sent}
            </Word>
            <Word x={424} y={54} k="is-quiet">
              {t.by}
            </Word>
          </g>
        </>
      );
    },
  },
};

const TRIP = {
  fr: {
    trips: "Trajets",
    kinds: ["Navette matin", "Navette soir", "Navette nuit"],
    status: "Navette en route",
    stops: ["Départ", "Arrêt", "Arrêt", "Arrivée"],
    done: "Arrêt suivant",
  },
  en: {
    trips: "Trips",
    kinds: ["Morning shuttle", "Evening shuttle", "Night shuttle"],
    status: "Shuttle on its way",
    stops: ["Start", "Stop", "Stop", "Arrival"],
    done: "Next stop",
  },
};
const ROUTE = "M206 356V288H292V204H376V124H424";

/* Konecta : le trajet et sa liste. La navette avance dessus. */
const transport = {
  back: (id: string, lang: Lang) => {
    const t = TRIP[lang];
    return (
      <Screen id={id}>
        <rect className="a-tint" x="176" y="58" width="340" height="390" />
        <path
          className="a-park"
          d="M304 58H364V112H304ZM218 216H280V276H218Z"
        />
        <path
          className="a-river"
          d="M176 176C240 150 250 250 330 262S430 330 520 300"
        />
        {[206, 292, 376, 440].map((x) => (
          <path key={x} className="a-street" d={`M${x} 58V448`} />
        ))}
        {[124, 204, 288, 356].map((y) => (
          <path key={y} className="a-street" d={`M176 ${y}H520`} />
        ))}
        <path className="a-street" d="M176 420L440 58" />
        {[
          [220, 76, 26, 34],
          [252, 88, 26, 22],
          [306, 138, 24, 52],
          [336, 138, 26, 30],
          [390, 140, 36, 50],
          [306, 220, 56, 20],
          [390, 218, 36, 56],
          [306, 302, 24, 40],
          [220, 302, 58, 18],
          [390, 302, 36, 40],
          [306, 370, 56, 28],
          [220, 372, 30, 26],
        ].map(([x, y, w, h]) => (
          <rect
            key={`${x}-${y}`}
            className="a-block"
            x={x}
            y={y}
            width={w}
            height={h}
            rx="3"
          />
        ))}
        <path className="a-route" d={ROUTE} />
        {[
          [206, 356],
          [292, 288],
          [376, 204],
          [424, 124],
        ].map(([cx, cy]) => (
          <circle key={cx} className="a-stop" cx={cx} cy={cy} r="8" />
        ))}
        <rect className="a-paper" x="40" y="58" width="136" height="390" />
        <path className="a-hair" d="M176 58V448" />
        <Word x={56} y={92} size={18} k="is-title">
          {t.trips}
        </Word>
        <rect
          className="a-tint"
          x="48"
          y="108"
          width="120"
          height="50"
          rx="4"
        />
        {t.kinds.map((word, i) => (
          <g key={word}>
            <circle
              className={i ? "a-soft" : "a-leaf"}
              cx="62"
              cy={127 + i * 58}
              r="5"
            />
            <Word x={74} y={131 + i * 58}>
              {word}
            </Word>
            <Bar x={74} y={141 + i * 58} w={[70, 54, 62][i]} />
          </g>
        ))}
        <path className="a-hair" d="M56 294H160" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <circle className="a-tint" cx="67" cy={320 + i * 32} r="11" />
            <circle className="a-soft" cx="67" cy={317 + i * 32} r="4" />
            <path
              className="a-soft"
              d={`M60 ${327 + i * 32}a7 6 0 0 1 14 0Z`}
            />
            <Bar x={86} y={317 + i * 32} w={[60, 46, 54][i]} />
          </g>
        ))}
      </Screen>
    );
  },
  front: (id: string, lang: Lang) => {
    const t = TRIP[lang];
    return (
      <Phone id={id}>
        <Mark
          id={`${id}-n`}
          href={konecta}
          x={490}
          y={106}
          w={68}
          k="a-paper"
        />
        <rect
          className="a-leaf"
          x="466"
          y="138"
          width="116"
          height="78"
          rx="6"
        />
        <path
          className="a-street is-dark"
          d="M494 138V216M546 138V216M466 164H582M466 194H582"
        />
        <path className="a-route is-still" d="M476 194H494V164H546V148" />
        <circle className="a-stop is-small" cx="546" cy="148" r="5" />
        <Word x={466} y={238} size={12} k="is-light">
          {t.status}
        </Word>
        <path className="a-hair is-dark" d="M472 260V350" />
        {t.stops.map((word, i) => (
          <g key={i}>
            <circle
              className={i < 2 ? "a-paper" : "a-case"}
              cx="472"
              cy={260 + i * 30}
              r="5"
            />
            <Word x={486} y={264 + i * 30} k={i < 2 ? "is-light" : "is-quiet"}>
              {word}
            </Word>
            <Bar x={540} y={257 + i * 30} w={[42, 32, 38, 28][i]} k="a-leaf" />
          </g>
        ))}
        <rect
          className="a-paper"
          x="466"
          y="368"
          width="116"
          height="28"
          rx="4"
        />
        <Word x={524} y={386} size={11} anchor="middle">
          {t.done}
        </Word>
      </Phone>
    );
  },
  details: {
    /* Arrivée sur l'avant-dernier tronçon. */
    back: () => (
      <g transform="translate(376 156)">
        <g className="a-shuttle">
          <circle className="a-hi" r="16" />
          <rect
            className="a-bg"
            x="-6"
            y="-9"
            width="12"
            height="17"
            rx="2.5"
          />
          <path className="a-hi" d="M-4-6H4V-1H-4Z" />
        </g>
      </g>
    ),
  },
};

type Drawing = Record<
  (typeof PLANES)[number],
  (id: string, lang: Lang) => ReactNode
> & {
  details: Partial<Record<(typeof PLANES)[number], (lang: Lang) => ReactNode>>;
};
const DRAWINGS: Record<Project["key"], Drawing> = {
  beautybay: beauty,
  levitation: edu,
  konecta: transport,
};

const Layer = ({ name, children }: { name: string; children: ReactNode }) => (
  <svg
    className={name}
    viewBox="0 0 640 400"
    preserveAspectRatio="xMidYMax meet"
    focusable="false"
  >
    {children}
  </svg>
);

/** Image d'un plan, avant ou après son animation. Affichée par index.css. */
/* `sync` : une image décodée à part serait d'abord peinte vide, et la carte ne
   serait qu'un rectangle vert. */
const Shot = ({
  src,
  size,
}: {
  src: string;
  size: { width: number; height: number };
}) => (
  <picture className="shot">
    <source type="image/avif" srcSet={`${src}.avif`} />
    <img src={`${src}.webp`} alt="" {...size} decoding="sync" />
  </picture>
);

/** `shots` remplace le fond par son image, pour la galerie en mouvement. Les
 *  détails restent dessinés par-dessus, avec ou sans elle : aucun échange quand
 *  ils s'animent. */
export default function ProjectArt({
  kind,
  lang,
  shots = false,
}: {
  kind: Project["key"];
  lang: Lang;
  shots?: boolean;
}) {
  /* useId() contient des « : », refusés dans url(#…). */
  const id = useId().replace(/:/g, "");
  const drawing = DRAWINGS[kind];
  return (
    <>
      {PLANES.map((plane) => (
        <div key={plane} className={`plane is-${plane}`} aria-hidden="true">
          <Layer name="art-base">{drawing[plane](id, lang)}</Layer>
          {shots && (
            <Shot
              src={shotPath(kind, lang, plane)}
              size={{ width: CROP[plane].width, height: CROP[plane].height }}
            />
          )}
          {drawing.details[plane] && (
            <Layer name="art-details">{drawing.details[plane](lang)}</Layer>
          )}
        </div>
      ))}
    </>
  );
}
