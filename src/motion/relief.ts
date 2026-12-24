import { Mesh, Program, Renderer, Texture, Triangle } from "ogl";
import { onFrame, stop } from "./ticker";

/* La photo n'est jamais redessinée : on lit ses pixels, décalés de 1,5 % au plus
   selon la profondeur (0 pour le visage), et on module à peine leur lumière. */
const vertex = /* glsl */ `
  attribute vec2 uv;
  attribute vec2 position;
  varying vec2 vUv;
  void main() {
    vUv = vec2(uv.x, 1.0 - uv.y);
    gl_Position = vec4(position, 0.0, 1.0);
  }
`;
const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D photo;
  uniform sampler2D relief;
  uniform vec2 shift;
  uniform vec2 light;
  uniform float power;
  uniform float ratio;
  varying vec2 vUv;
  void main() {
    float depth = texture2D(relief, vUv).b * 2.0 - 1.004;
    vec2 uv = vUv - shift * depth;
    vec4 color = texture2D(photo, uv);
    vec2 slope = texture2D(relief, uv).rg * 2.0 - 1.004;
    vec2 away = (light - uv) * vec2(1.0, ratio);
    float near = exp(-dot(away, away) * 3.0);
    float facing = dot(slope, away / (length(away) + 0.35));
    float gain = 1.0 + power * (0.24 * facing + 0.12 * near);
    gl_FragColor = vec4(min(color.rgb * gain, vec3(color.a)), color.a);
  }
`;

const MAX_SHIFT = 0.015;
const MAX_DPR = 1.5;

/* Lu dans le cache du navigateur et décodé hors du fil principal. */
const loadBitmap = async (url: string) =>
  createImageBitmap(await (await fetch(url)).blob(), {
    premultiplyAlpha: "premultiply",
  });

const idle = () =>
  new Promise<unknown>((done) =>
    "requestIdleCallback" in window
      ? window.requestIdleCallback(done, { timeout: 500 })
      : setTimeout(done, 50),
  );

const finished = async (gl: WebGL2RenderingContext) => {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  for (let tries = 0; fence && tries < 100; tries++) {
    await new Promise((done) => setTimeout(done, 20));
    if (gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) return;
  }
  throw new Error("Carte graphique trop lente");
};

export async function mountRelief(
  figure: HTMLElement,
  image: HTMLImageElement,
  reliefUrl: string,
) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  /* Le contexte est demandé ici : refusé si la machine le rend sans carte
     graphique. OGL reprend ensuite celui du canvas. */
  const context = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    premultipliedAlpha: true,
    failIfMajorPerformanceCaveat: true,
  });
  if (!context) throw new Error("WebGL indisponible");

  const [photo, relief] = await Promise.all([
    loadBitmap(image.currentSrc),
    loadBitmap(reliefUrl),
  ]);

  const renderer = new Renderer({ canvas, alpha: true, depth: false });
  const { gl } = renderer;
  const texture = (bitmap: ImageBitmap) =>
    new Texture(gl, {
      image: bitmap as unknown as HTMLImageElement,
      flipY: false,
      generateMipmaps: false,
      minFilter: gl.LINEAR,
    });
  const uniforms = {
    photo: { value: texture(photo) },
    relief: { value: texture(relief) },
    shift: { value: [0, 0] },
    light: { value: [0.5, 0.2] },
    power: { value: 0 },
    ratio: { value: photo.height / photo.width },
  };
  const mesh = new Mesh(gl, {
    geometry: new Triangle(gl),
    program: new Program(gl, {
      vertex,
      fragment,
      uniforms,
      depthTest: false,
      depthWrite: false,
    }),
  });

  const fit = () => {
    renderer.dpr = Math.min(window.devicePixelRatio, MAX_DPR);
    renderer.setSize(figure.offsetWidth, figure.offsetHeight);
    // OGL écrit une taille en pixels : la feuille de style décide.
    canvas.style.width = canvas.style.height = "";
    // Tout de suite : changer la taille vide le canvas.
    renderer.render({ scene: mesh });
  };

  /* Textures, puis un premier dessin, hors de la page : la carte graphique
     compile de son côté et la page ne l'attend jamais. */
  for (const { value } of [uniforms.photo, uniforms.relief]) {
    await idle();
    value.update();
  }
  await idle();
  fit();
  await finished(context);

  /* Position visée et position affichée : la seconde rejoint la première en
     douceur, quelle que soit la cadence de l'écran. */
  const goal = { x: 0, y: 0, lx: 0.5, ly: 0.2, power: 0 };
  const now = { ...goal };
  let last = 0;
  let visible = true;
  let slow = 0;
  let measured = 0;

  const draw = (time: number) => {
    if (!visible) {
      last = 0;
      return false;
    }
    const gap = last ? time - last : 16;
    if (last && measured < 40) {
      measured++;
      if (gap > 28) slow++;
      if (slow > 12) {
        unmount();
        return false;
      }
    }
    last = time;
    const ease = 1 - Math.exp(-Math.min(gap, 50) / 180);
    let rest = 0;
    for (const key of Object.keys(goal) as (keyof typeof goal)[]) {
      const step = goal[key] - now[key];
      now[key] += step * ease;
      rest = Math.max(rest, Math.abs(step));
    }
    uniforms.shift.value = [now.x * MAX_SHIFT, now.y * MAX_SHIFT];
    uniforms.light.value = [now.lx, now.ly];
    uniforms.power.value = now.power;
    renderer.render({ scene: mesh });
    if (rest > 0.002) return true;
    last = 0;
    return false;
  };

  const resize = () => {
    if (
      renderer.width !== figure.offsetWidth ||
      renderer.height !== figure.offsetHeight
    )
      fit();
  };
  const move = (event: PointerEvent) => {
    if (!visible || event.pointerType === "touch") return;
    // Les projets couvrent le portrait : rien à animer dessous.
    if (document.documentElement.dataset.zone !== "hero") return;
    const box = figure.getBoundingClientRect();
    // Sens inverse de la souris : les bras, plus proches, glissent davantage.
    goal.x = 1 - (2 * event.clientX) / window.innerWidth;
    goal.y = 1 - (2 * event.clientY) / window.innerHeight;
    goal.lx = (event.clientX - box.left) / box.width;
    goal.ly = (event.clientY - box.top) / box.height;
    goal.power = 1;
    onFrame(draw);
  };
  const leave = () => {
    goal.x = goal.y = goal.power = 0;
    onFrame(draw);
  };
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  const size = new ResizeObserver(resize);
  const page = document.documentElement;
  const unmount = () => {
    stop(draw);
    sight.disconnect();
    size.disconnect();
    window.removeEventListener("pointermove", move);
    page.removeEventListener("pointerleave", leave);
    figure.classList.remove("is-live");
    canvas.remove();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  };

  figure.append(canvas);
  canvas.addEventListener("webglcontextlost", unmount, { once: true });
  sight.observe(figure);
  size.observe(figure);
  window.addEventListener("pointermove", move, { passive: true });
  page.addEventListener("pointerleave", leave);
  onFrame(() => figure.classList.add("is-live"));
  return unmount;
}
