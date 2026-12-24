import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";

/* L'appareil lent : ni carte vide, ni animation qui traîne. */

const PLACES = [0, 1, 2];
const galleryTop = (page: Page, step: number) =>
  page.evaluate((index) => {
    const gallery = document.querySelector<HTMLElement>(".gallery")!;
    const top = gallery.getBoundingClientRect().top + scrollY;
    return top + (0.8 + index * 1.05 + 0.2) * innerHeight;
  }, step);
const scrollTo = (page: Page, y: number) =>
  page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
const card = (page: Page, index: number) =>
  page.locator(".project-card").nth(index);
/* La carte est posée au centre de l'écran. */
const settled = (page: Page, index: number) =>
  expect
    .poll(
      () =>
        card(page, index).evaluate((el) => {
          const box = el.getBoundingClientRect();
          const middle = document.body.clientWidth / 2;
          return (
            Math.abs(box.left + box.width / 2 - middle) < 2 &&
            box.top > 0 &&
            box.bottom < innerHeight
          );
        }),
      { timeout: 20000 },
    )
    .toBe(true);

/** Part de l'image prise par l'écran clair du dessin, de 0 à 1. */
const light = async (image: Buffer, clip?: sharp.Region) => {
  const pixels = sharp(image);
  if (clip) pixels.extract(clip);
  const { data, info } = await pixels
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let found = 0;
  for (let i = 0; i < data.length; i += info.channels)
    if (data[i] > 165 && data[i + 1] > 175 && data[i + 2] > 160) found++;
  return found / (info.width * info.height);
};
/* Un dessin en couvre un tiers au moins ; un rectangle vert, rien. */
const DRAWN = 0.2;

const visit = async (page: Page, url: string) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("jm-intro", "1");
    localStorage.setItem("cookie-consent", "denied");
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(url, { waitUntil: "commit" });
  await page.waitForSelector("html[data-zone]", {
    state: "attached",
    timeout: 60000,
  });
};
const slowDown = async (page: Page) => {
  const client = await page.context().newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 300,
    downloadThroughput: 90_000,
    uploadThroughput: 90_000,
  });
  await client.send("Emulation.setCPUThrottlingRate", { rate: 6 });
  return client;
};

for (const [way, steps, url] of [
  ["down", [0, 1, 2], "/fr"],
  ["up", [2, 1, 0], "/fr#apropos"],
] as const)
  test(`a card is never empty with a 6x slower CPU and a slow network, ${way}`, async ({
    page,
  }) => {
    test.setTimeout(150000);
    const client = await slowDown(page);
    await visit(page, url);
    // Chaque image que le navigateur affiche vraiment, pas une capture arrangée.
    const frames: string[] = [];
    client.on("Page.screencastFrame", ({ data, sessionId }) => {
      frames.push(data);
      client
        .send("Page.screencastFrameAck", { sessionId })
        .catch(() => undefined);
    });
    await client.send("Page.startScreencast", {
      format: "jpeg",
      quality: 80,
      maxWidth: 1440,
      maxHeight: 900,
    });
    for (const step of steps) {
      await scrollTo(page, await galleryTop(page, step));
      await settled(page, step);
      frames.length = 0;
      // Plus long que l'animation et le retour à l'image fixe.
      await page.waitForTimeout(2600);
      const box = (await card(page, step).boundingBox())!;
      const seen = [...frames.map((data) => Buffer.from(data, "base64"))];
      seen.push(await page.screenshot());
      for (const image of seen) {
        const { width = 1440 } = await sharp(image).metadata();
        const scale = width / 1440;
        const share = await light(image, {
          left: Math.round(box.x * scale),
          top: Math.round(box.y * scale),
          width: Math.floor(box.width * scale),
          height: Math.floor(box.height * scale),
        });
        expect(share, `carte ${step + 1}`).toBeGreaterThan(DRAWN);
      }
    }
  });

test("a card keeps its drawing when an image fails, and on a direct link", async ({
  page,
}) => {
  await page.route(/images\/projects\/levitation/, (route) => route.abort());
  await visit(page, "/fr#levitation");
  await expect(page.locator("dialog.detail")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog.detail")).toBeHidden();
  for (const step of [1, 0, 2, 1]) {
    await scrollTo(page, await galleryTop(page, step));
    await settled(page, step);
    expect(await light(await card(page, step).screenshot())).toBeGreaterThan(
      DRAWN,
    );
  }
  await expect(page.locator(".gallery")).not.toHaveAttribute("data-shots", "");
});

test("a fast crossing and a return show complete drawings", async ({
  page,
}) => {
  await visit(page, "/fr");
  await expect(page.locator(".gallery")).toHaveAttribute("data-shots", "");
  const tops = await Promise.all(PLACES.map((step) => galleryTop(page, step)));
  for (const y of [tops[0], tops[2], tops[0], tops[2], tops[1]]) {
    await scrollTo(page, y);
    await page.waitForTimeout(50);
  }
  await settled(page, 1);
  // L'image complète est là, ou bien le dessin qui l'a remplacée.
  await expect(page.locator(".project[data-live]")).toHaveCount(0);
  for (const step of PLACES) {
    const shots = page.locator(".project").nth(step).locator(".shot");
    await expect(shots).toHaveCount(2);
    expect(
      await shots.evaluateAll((all) =>
        all.every((el) => {
          const image = el.querySelector("img")!;
          return (
            getComputedStyle(el).display === "block" &&
            image.complete &&
            image.naturalWidth > 0 &&
            image.decoding === "sync"
          );
        }),
      ),
    ).toBe(true);
  }
  expect(await light(await card(page, 1).screenshot())).toBeGreaterThan(DRAWN);
});

type Held = Window & { held?: Map<Element, Animation[]> };
/* Tout ce que la carte montre pendant que ses détails s'animent, image par
   image : le temps des animations est arrêté, puis avancé à la main. */
test("only the details move, and nothing ever fades out", async ({ page }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => {
    // La page ne retire pas data-live : le test décide de la fin.
    const later = window.setTimeout;
    window.setTimeout = ((task: () => void, ms: number) =>
      ms === 1250 ? 0 : later(task, ms)) as typeof setTimeout;
    // Arrêtées dès leur départ : finies, le navigateur les oublierait.
    const held = ((window as Held).held = new Map());
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        const el = target as Element;
        if (!el.hasAttribute("data-live") || held.has(el)) continue;
        const all = el
          .getAnimations({ subtree: true })
          .filter((one) => one instanceof CSSAnimation);
        all.forEach((one) => one.pause());
        held.set(el, all);
      }
    }).observe(document, { attributeFilter: ["data-live"], subtree: true });
  });
  await visit(page, "/fr");
  await expect(page.locator(".gallery")).toHaveAttribute("data-shots", "");
  /* Où chaque dessin a le droit de changer, dans son repère de 640×400. */
  const zones = [
    [
      [500, 138, 548, 258],
      [464, 330, 584, 364],
    ],
    [
      [370, -4, 614, 70],
      [516, 374, 570, 400],
    ],
    [[186, 104, 444, 376]],
  ];
  for (const step of PLACES) {
    const project = page.locator(".project").nth(step);
    await scrollTo(page, await galleryTop(page, step));
    await expect(project).toHaveAttribute("data-live", "");
    await settled(page, step);
    // La carte finit de glisser et ses textes de venir.
    await page.waitForTimeout(900);
    const at = async (time: number | null) => {
      await project.evaluate((el, ms) => {
        if (ms === null) return el.removeAttribute("data-live");
        for (const one of (window as Held).held!.get(el)!) one.currentTime = ms;
      }, time);
      const { data, info } = await sharp(await card(page, step).screenshot())
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { data, ...info };
    };
    const end = await at(1200);
    const scale = Math.min(end.width / 640, end.height / 400);
    const left = (end.width - 640 * scale) / 2;
    const top = end.height - 400 * scale;
    /* Les pixels changés ailleurs, avec leur place dans le dessin. */
    const outside = (a: typeof end, b: typeof end) => {
      const changed: string[] = [];
      for (let i = 0; i < a.data.length; i += a.channels) {
        const pixel = i / a.channels;
        const x = ((pixel % a.width) - left) / scale;
        const y = (Math.floor(pixel / a.width) - top) / scale;
        const allowed = zones[step].some(
          ([x0, y0, x1, y1]) => x >= x0 && x <= x1 && y >= y0 && y <= y1,
        );
        if (allowed) continue;
        for (let c = 0; c < 3; c++)
          if (a.data[i + c] !== b.data[i + c]) {
            changed.push(
              `${Math.round(x)},${Math.round(y)}: ${Math.abs(a.data[i + c] - b.data[i + c])}`,
            );
            break;
          }
      }
      return changed.slice(0, 40);
    };
    for (const time of [0, 150, 300, 450, 600, 750, 900, 1050])
      expect(outside(await at(time), end), `${step}, ${time} ms`).toEqual([]);
    // Les détails, eux, bougent bien.
    expect(Buffer.compare((await at(400)).data, end.data)).not.toBe(0);
    // La dernière image de l'animation et le dessin au repos : identiques.
    const rest = await at(null);
    expect(Buffer.compare(rest.data, end.data), `${step}, repos`).toBe(0);
  }
});

/* Le temps que voit la page : la durée de chaque image est choisie, quelle que
   soit la charge de la machine qui teste. */
const pace = (page: Page, gaps: number[]) =>
  page.addInitScript((list) => {
    const real = window.requestAnimationFrame.bind(window);
    let last = -1;
    let time = 0;
    let count = 0;
    window.requestAnimationFrame = (task) =>
      real((at) => {
        if (at !== last) time += list[count++ % list.length];
        last = at;
        task(time);
      });
  }, gaps);
/* Un défilement continu, quelques pixels par image. */
const roll = (page: Page, count: number) =>
  page.evaluate(
    (total) =>
      new Promise<void>((done) => {
        let left = total;
        const next = () => {
          if (!left--) return done();
          window.scrollBy({ top: 6, behavior: "instant" });
          requestAnimationFrame(next);
        };
        next();
      }),
    count,
  );

test("a slow device switches to the light mode by itself", async ({ page }) => {
  await pace(page, [17, 34, 17, 51]);
  await visit(page, "/fr");
  const root = page.locator("html");
  await expect(root).not.toHaveAttribute("data-light", "");
  await roll(page, 110);
  await expect(root).toHaveAttribute("data-light", "");
  // Les dessins : des images fixes.
  await expect(page.locator(".gallery")).toHaveAttribute("data-shots", "");
  for (const step of PLACES) {
    await scrollTo(page, await galleryTop(page, step));
    await settled(page, step);
    await expect(page.locator(".project[data-live]")).toHaveCount(0);
    await expect(page.locator(".art-base:visible")).toHaveCount(0);
  }
  // Le point : posé sur la première ligne, celle qui est allumée.
  await page.evaluate(() =>
    document.querySelector("#apropos li:last-child")!.scrollIntoView(),
  );
  await expect(page.locator("#apropos li").first()).toHaveAttribute(
    "data-lit",
    "",
  );
  // Les vagues : immobiles.
  await page.evaluate(() =>
    document.querySelector(".waves")!.scrollIntoView({ block: "center" }),
  );
  await page.waitForTimeout(300);
  expect(
    await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            ({ effect, playState }) =>
              playState === "running" &&
              (effect as KeyframeEffect).target!.closest(".waves"),
          ).length,
    ),
  ).toBe(0);
});

for (const [name, gaps, light] of [
  ["60 images a second", [17, 16, 17], false],
  ["a steady 30 images a second", [33, 34, 33], false],
  [
    "a switch from 60 to 30",
    [...Array(60).fill(17), ...Array(60).fill(33)],
    false,
  ],
  ["a few late images", [...Array(17).fill(17), 50], false],
  ["jolts", [17, 33, 17, 67], true],
  ["one image in three over 50 ms", [33, 33, 60], true],
  ["a steady 15 images a second", [67], true],
] as [string, number[], boolean][])
  test(`${name}: ${light ? "light mode" : "animations kept"}`, async ({
    page,
  }) => {
    await pace(page, gaps);
    await visit(page, "/fr");
    await roll(page, 200);
    const root = page.locator("html");
    if (light) return expect(root).toHaveAttribute("data-light", "");
    await expect(root).not.toHaveAttribute("data-light", "");
    await scrollTo(page, await galleryTop(page, 1));
    await expect(page.locator(".project").nth(1)).toHaveAttribute(
      "data-live",
      "",
    );
  });

test("the page keeps its layout when the app starts after four seconds", async ({
  page,
}) => {
  await page.route(/\/assets\/.*\.js$/, async (route) => {
    await new Promise((done) => setTimeout(done, 4600));
    await route.continue();
  });
  await visit(page, "/fr");
  await expect(page.locator("html")).toHaveClass(/js/);
  await scrollTo(page, await galleryTop(page, 1));
  await settled(page, 1);
});
