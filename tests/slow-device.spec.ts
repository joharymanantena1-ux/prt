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

test("a drawing that is not ready in 300 ms stays a still image", async ({
  page,
}) => {
  await visit(page, "/fr");
  await expect(page.locator(".gallery")).toHaveAttribute("data-shots", "");
  const second = page.locator(".project").nth(1);
  // Le navigateur se bloque dès que le dessin est demandé.
  await second.evaluate((el) => {
    const states: string[] = ((window as { states?: string[] }).states = []);
    new MutationObserver(() => {
      states.push(el.hasAttribute("data-live") ? "live" : "still");
      if (!el.hasAttribute("data-mount")) return;
      const until = performance.now() + 400;
      while (performance.now() < until);
    }).observe(el, { attributeFilter: ["data-mount", "data-live"] });
  });
  await scrollTo(page, await galleryTop(page, 1));
  await expect(second).toHaveAttribute("data-seen", "");
  await expect(second).not.toHaveAttribute("data-mount", "");
  await page.waitForTimeout(300);
  const states = await page.evaluate(
    () => (window as { states?: string[] }).states,
  );
  expect(states!.length).toBeGreaterThan(1);
  expect(states).not.toContain("live");
  await expect(second.locator(".shot").first()).toBeVisible();
});

/* Le temps que voit la page : chaque image dure `gap` ms, quelle que soit la
   charge de la machine qui teste. */
const pace = (page: Page, gap: number) =>
  page.addInitScript((ms) => {
    const real = window.requestAnimationFrame.bind(window);
    let last = -1;
    let time = 0;
    window.requestAnimationFrame = (task) =>
      real((at) => {
        if (at !== last) time += ms;
        last = at;
        task(time);
      });
  }, gap);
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
  await pace(page, 40);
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
    await expect(page.locator(".project .plane svg:visible")).toHaveCount(0);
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

test("a normal device keeps its animations", async ({ page }) => {
  await pace(page, 17);
  await visit(page, "/fr");
  await roll(page, 200);
  await expect(page.locator("html")).not.toHaveAttribute("data-light", "");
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
