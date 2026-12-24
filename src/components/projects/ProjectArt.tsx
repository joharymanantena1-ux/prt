import { useId, type ReactNode } from "react";
import type { Lang } from "@/i18n/routes";
import type { Project } from "@/data/projects";
import beautybay from "@/assets/logos/beautybay.png";
import konecta from "@/assets/logos/konecta.png";

/**
 * Illustrations des trois projets, dans la palette du site : une fenêtre et,
 * devant son bord droit, un second plan. Ce ne sont pas des captures, et elles
 * ne montrent ni chiffre ni donnée. Un seul détail citron par dessin.
 *
 * Classes (index.css) : `a-bg` fond, `a-1` à `a-3` du plus discret au plus
 * clair, `a-line` traits, `a-hi` citron.
 */
type Box = { x: number; y: number; w: number; h: number };

const WINDOW = { x: 60, y: 44, w: 440, bar: 22, h: 297 };
const SCREEN: Box = { x: 60, y: 66, w: 440, h: 275 };
const PHONE: Box = { x: 454, y: 122, w: 120, h: 244 };

const Bar = ({
  x,
  y,
  w,
  h = 6,
  k = "a-2",
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  k?: string;
}) => <rect className={k} x={x} y={y} width={w} height={h} rx={h / 2} />;

function Window({ id, children }: { id: string; children: ReactNode }) {
  const { x, y, w, bar, h } = WINDOW;
  return (
    <>
      <clipPath id={`${id}-w`}>
        <rect x={x} y={y} width={w} height={h} rx="8" />
      </clipPath>
      <g clipPath={`url(#${id}-w)`}>
        <rect className="a-bg" x={x} y={y} width={w} height={h} />
        {children}
      </g>
      <rect
        className="a-line"
        x={x}
        y={y}
        width={w}
        height={h}
        rx="8"
        fill="none"
      />
      <path className="a-line" d={`M${x} ${y + bar}h${w}`} />
      {[14, 25, 36].map((dx) => (
        <circle key={dx} className="a-2" cx={x + dx} cy={y + 11} r="3" />
      ))}
    </>
  );
}

function Phone({ id, children }: { id: string; children: ReactNode }) {
  const { x, y, w, h } = PHONE;
  return (
    <>
      <clipPath id={`${id}-p`}>
        <rect x={x} y={y} width={w} height={h} rx="16" />
      </clipPath>
      <g clipPath={`url(#${id}-p)`}>
        <rect className="a-bg" x={x} y={y} width={w} height={h} />
        {children}
      </g>
      <rect
        className="a-frame"
        x={x}
        y={y}
        width={w}
        height={h}
        rx="16"
        fill="none"
      />
    </>
  );
}

/** Le vrai logo, découpé dans un aplat de la palette. */
function Mark({
  id,
  href,
  x,
  y,
  w,
}: {
  id: string;
  href: string;
  x: number;
  y: number;
  w: number;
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
      <rect className="a-3" {...box} mask={`url(#${id})`} />
    </>
  );
}

/* BeautyBay : le même composant sur le web et dans l'application. */
function Beauty({ id }: { id: string }) {
  const tile = (x: number, y: number, w: number, h: number, hot = false) => (
    <g key={`${x}-${y}`}>
      <rect
        className={hot ? "a-hi" : "a-1"}
        x={x}
        y={y}
        width={w}
        height={h}
        rx="4"
      />
      <Bar x={x} y={y + h + 8} w={w * 0.7} />
      <Bar x={x} y={y + h + 19} w={w * 0.4} k="a-1" />
    </g>
  );
  return (
    <>
      <Window id={id}>
        <Mark id={`${id}-m`} href={beautybay} x={46} y={74} w={84} />
        {[300, 346, 392].map((x) => (
          <Bar key={x} x={x} y={85} w={32} />
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) =>
          tile(78 + (i % 3) * 124, 116 + Math.floor(i / 3) * 112, 108, 70),
        )}
        <rect
          className="a-edge"
          x="196"
          y="110"
          width="120"
          height="82"
          rx="8"
        />
      </Window>
      <Phone id={id}>
        <Mark id={`${id}-n`} href={beautybay} x={446} y={132} w={60} />
        {tile(468, 164, 92, 78, true)}
        {tile(468, 286, 92, 78)}
      </Phone>
    </>
  );
}

/* Levitation : le tableau des notes, le bulletin, et le SMS envoyé. */
function Edu({ id, lang }: { id: string; lang: Lang }) {
  return (
    <>
      <Window id={id}>
        <rect className="a-0" x="60" y="66" width="76" height="275" />
        {[90, 112, 134, 156, 178].map((y, i) => (
          <Bar key={y} x={74} y={y} w={i ? 38 : 48} k={i ? "a-1" : "a-3"} />
        ))}
        <Bar x={156} y={88} w={132} h={11} k="a-3" />
        <Bar x={156} y={108} w={84} />
        <path className="a-line" d="M156 140H484" />
        {[0, 1, 2, 3, 4].map((r) => (
          <g key={r}>
            <circle className="a-1" cx="166" cy={160 + r * 38} r="9" />
            <Bar x={184} y={157 + r * 38} w={[84, 66, 90, 58, 76][r]} />
            {[300, 346, 392, 438].map((x, c) => (
              <g key={x}>
                <Bar x={x} y={151 + r * 38} w={36} h={18} k="a-0" />
                <Bar x={x + 9} y={157 + r * 38} w={[18, 12, 16][(r + c) % 3]} />
              </g>
            ))}
            <path className="a-line" d={`M156 ${179 + r * 38}H484`} />
          </g>
        ))}
      </Window>
      <rect className="a-bg" x="444" y="150" width="140" height="190" rx="8" />
      <rect
        className="a-frame"
        x="444"
        y="150"
        width="140"
        height="190"
        rx="8"
        fill="none"
      />
      <Bar x={460} y={170} w={72} h={9} k="a-3" />
      <Bar x={460} y={187} w={44} />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <Bar x={460} y={216 + i * 21} w={[60, 48, 66, 54, 44][i]} k="a-1" />
          <Bar x={546} y={216 + i * 21} w={22} />
        </g>
      ))}
      <g className="art-note">
        <rect className="a-bg" x="342" y="20" width="258" height="58" rx="29" />
        <rect
          className="a-frame"
          x="342"
          y="20"
          width="258"
          height="58"
          rx="29"
          fill="none"
        />
        <circle className="a-hi" cx="371" cy="49" r="16" />
        <path className="a-tick" d="M364 49l5 5 9-10" />
        <text className="a-text" x="398" y="46">
          {lang === "fr"
            ? "Bulletin envoyé par SMS"
            : "Report card sent by SMS"}
        </text>
        <text className="a-text is-quiet" x="398" y="63">
          {lang === "fr" ? "Workflow n8n" : "n8n workflow"}
        </text>
      </g>
    </>
  );
}

const ROUTE = "M92 304H196V204H330V118H420";

/* Konecta : l'itinéraire optimisé et l'application du chauffeur. */
function Transport({ id, lang }: { id: string; lang: Lang }) {
  return (
    <>
      <Window id={id}>
        {[118, 196, 263, 330, 420].map((x) => (
          <path key={x} className="a-street" d={`M${x} 66V341`} />
        ))}
        {[118, 162, 204, 256, 304].map((y) => (
          <path key={y} className="a-street" d={`M60 ${y}H500`} />
        ))}
        <path className="a-street" d="M60 304L300 66" />
        {[
          [204, 126, 51, 28],
          [271, 212, 51, 36],
          [340, 170, 70, 26],
          [126, 212, 62, 36],
          [340, 264, 70, 32],
        ].map(([x, y, w, h]) => (
          <rect
            key={`${x}-${y}`}
            className="a-0"
            x={x}
            y={y}
            width={w}
            height={h}
            rx="3"
          />
        ))}
        {/* Se trace une fois à l'arrivée du dessin. */}
        <path className="a-route" d={ROUTE} pathLength={1} />
        {[
          [92, 304],
          [196, 204],
          [330, 204],
          [420, 118],
        ].map(([cx, cy]) => (
          <circle
            key={`${cx}-${cy}`}
            className="a-stop"
            cx={cx}
            cy={cy}
            r="7"
          />
        ))}
        <circle className="a-hi" cx="330" cy="160" r="10" />
      </Window>
      <g className="art-note">
        <rect className="a-bg" x="98" y="138" width="206" height="44" rx="22" />
        <rect
          className="a-frame"
          x="98"
          y="138"
          width="206"
          height="44"
          rx="22"
          fill="none"
        />
        <text className="a-text" x="201" y="165" textAnchor="middle">
          {lang === "fr" ? "Navette en route" : "Shuttle on its way"}
        </text>
      </g>
      <Phone id={id}>
        <Mark id={`${id}-m`} href={konecta} x={468} y={138} w={72} />
        <Bar x={468} y={172} w={86} h={8} k="a-3" />
        <rect className="a-0" x="468" y="192" width="92" height="66" rx="5" />
        <path className="a-route is-still" d="M478 246H506V222H546V204" />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <circle className="a-1" cx="475" cy={278 + i * 22} r="6" />
            <Bar x={490} y={275 + i * 22} w={[60, 46, 54][i]} />
          </g>
        ))}
        <rect className="a-3" x="468" y="340" width="92" height="18" rx="4" />
      </Phone>
    </>
  );
}

export default function ProjectArt({
  kind,
  lang,
}: {
  kind: Project["key"];
  lang: Lang;
}) {
  /* useId() contient des « : », refusés dans url(#…). */
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="36 8 588 372" aria-hidden="true" focusable="false">
      {kind === "beautybay" && <Beauty id={id} />}
      {kind === "levitation" && <Edu id={id} lang={lang} />}
      {kind === "konecta" && <Transport id={id} lang={lang} />}
    </svg>
  );
}
