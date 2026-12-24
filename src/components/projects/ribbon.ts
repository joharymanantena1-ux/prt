/* La courbe sur laquelle glissent les cartes. Le ruban dessiné et le mouvement
   lisent la même formule : une carte est toujours posée dessus.

   `at` est la place d'une carte : 0 au centre, 1 pour la voisine de droite.
   Les longueurs sont en part de la largeur de l'écran. */
export const STEP = 0.56;
const TILT = 6;
const SMALL = 0.78;
const DROP = (Math.tan((TILT * Math.PI) / 180) * 2 * STEP) / Math.PI;

const drop = (at: number) => DROP * (1 - Math.cos((at * Math.PI) / 2));

export const place = (at: number) => {
  const near = Math.min(1, Math.abs(at));
  return {
    x: at * STEP,
    y: drop(at),
    turn: TILT * Math.sin((Math.max(-1, Math.min(1, at)) * Math.PI) / 2),
    scale: 1 - (1 - SMALL) * near,
  };
};

/** Le tracé, pour une largeur d'écran de 1000. */
export const CURVE = (() => {
  const points = 16;
  const y = (x: number) => 1000 * drop((x / 1000 - 0.5) / STEP);
  const n = (value: number) => +value.toFixed(1);
  const step = 1120 / points;
  let path = "";
  for (let i = 0; i <= points; i++) {
    const x = -60 + i * step;
    path += `${i ? "L" : "M"}${n(x)} ${n(y(x))}`;
  }
  return path;
})();
