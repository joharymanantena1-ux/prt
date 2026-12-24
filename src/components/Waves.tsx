import { useRef } from "react";
import { useSwell } from "@/motion/useSwell";

/* Une vague se répète tous les PERIOD ; la bande en contient trois et avance
   d'une seule, donc la boucle est sans saut. Les tracés sont calculés une fois
   pour toutes : à l'écran, seuls des `transform` bougent. */
const PERIOD = 400;
const HEIGHT = 160;
const STEPS = 12;

type Shape = { middle: number; tall: number; second: number; turn: number };

const crest = ({ middle, tall, second, turn }: Shape) => {
  const at = (x: number) => {
    const angle = (x / PERIOD) * 2 * Math.PI + turn;
    return middle - tall * Math.sin(angle) - second * Math.sin(2 * angle + 1);
  };
  const slope = (x: number) => (at(x + 0.5) - at(x - 0.5)) / 3;
  const step = PERIOD / STEPS;
  const n = (value: number) => +value.toFixed(1);
  let path = `M0 ${n(at(0))}`;
  for (let i = 0; i < STEPS * 3; i++) {
    const from = i * step;
    const to = from + step;
    path += `C${n(from + step / 3)} ${n(at(from) + slope(from) * step)} ${n(to - step / 3)} ${n(at(to) - slope(to) * step)} ${n(to)} ${n(at(to))}`;
  }
  return path;
};
const filled = (shape: Shape) => `${crest(shape)}V${HEIGHT}H0Z`;

const BACK = filled({ middle: 52, tall: 26, second: 9, turn: 0 });
const LEAF = filled({ middle: 80, tall: 24, second: 8, turn: 2.2 });
const THREAD = crest({ middle: 66, tall: 26, second: 7, turn: 4 });
const FRONT = filled({ middle: 112, tall: 22, second: 7, turn: 1.1 });

const Layer = ({ name, path }: { name: string; path: string }) => (
  <svg
    className={`wave is-${name}`}
    viewBox={`0 0 ${PERIOD * 3} ${HEIGHT}`}
    preserveAspectRatio="none"
    focusable="false"
  >
    <path d={path} vectorEffect="non-scaling-stroke" />
  </svg>
);

/* La vague qui passe du hero aux projets : un ruban forêt clair, son liseré
   citron de 3 px et le fond des projets dessous. */
const RISE = { middle: 48, tall: 26, second: 8, turn: 4 };
const RISE_BAND = filled(RISE);
const RISE_LINE = `${crest(RISE)}V${HEIGHT}H0Z`;
const RISE_GROUND = filled({ middle: 124, tall: 20, second: 6, turn: 4.7 });

/** Vague du hero aux projets. Le liseré est la même forme, 3 px plus haut : il
 *  garde son épaisseur quand la vague s'aplatit (motion/useGallery.ts). */
export function RiseWave() {
  return (
    <div className="rise" aria-hidden="true">
      <Layer name="edge" path={RISE_LINE} />
      <svg
        className="wave is-band"
        viewBox={`0 0 ${PERIOD * 3} ${HEIGHT}`}
        preserveAspectRatio="none"
        focusable="false"
      >
        <path d={RISE_BAND} />
        <path className="rise-ground" d={RISE_GROUND} />
      </svg>
    </div>
  );
}

/** La vague qui remplit un bouton : la même courbe, une période par largeur. */
const FILL = filled({ middle: 26, tall: 20, second: 5, turn: 1 });
export const Fill = () => (
  <svg
    className="fill"
    viewBox={`0 0 ${PERIOD * 3} ${HEIGHT}`}
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false"
  >
    <path d={FILL} />
  </svg>
);

/** Séparation en rubans. La vague de devant a la couleur de la section qui
 *  suit : elle en est le bord haut. */
export default function Waves({ className = "" }: { className?: string }) {
  const waves = useRef<HTMLDivElement>(null);
  useSwell(waves);
  return (
    <div ref={waves} className={`waves ${className}`.trim()} aria-hidden="true">
      <div className="waves-swell">
        <Layer name="back" path={BACK} />
        <Layer name="leaf" path={LEAF} />
        <Layer name="thread" path={THREAD} />
        <div className="wave-rise">
          <Layer name="front" path={FRONT} />
        </div>
      </div>
    </div>
  );
}
