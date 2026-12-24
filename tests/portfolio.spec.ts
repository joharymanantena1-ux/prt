import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { existsSync, readdirSync, readFileSync } from "node:fs";

/* Sans l'ouverture ni le bandeau cookies, sauf dans leurs tests. Sans le mode
   léger non plus : la machine qui teste peut être chargée. Il a les siens, dans
   slow-device.spec.ts. */
const quiet = async (page: Page) =>
  page.addInitScript(() => {
    const set = Element.prototype.setAttribute;
    Element.prototype.setAttribute = function (name, value) {
      if (name !== "data-light") set.call(this, name, value);
    };
    sessionStorage.setItem("jm-intro", "1");
    if (!localStorage.getItem("cookie-consent"))
      localStorage.setItem("cookie-consent", "denied");
  });
const scrollTo = (page: Page, y: number) =>
  page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
/* Où défiler pour qu'un projet soit posé au centre (motion/useGallery.ts). */
const galleryTop = (page: Page, step: number) =>
  page.evaluate((index) => {
    const gallery = document.querySelector<HTMLElement>(".gallery")!;
    const top = gallery.getBoundingClientRect().top + scrollY;
    return top + (0.8 + index * 1.05 + 0.2) * innerHeight;
  }, step);
const current = (page: Page) => page.locator(".project[data-on] h3");
/* Écart entre le milieu de la carte et celui de l'écran. */
const offCentre = (page: Page, index: number) =>
  page
    .locator(".project-card")
    .nth(index)
    .evaluate((el) => {
      const box = el.getBoundingClientRect();
      return Math.abs(
        Math.round(box.left + box.width / 2 - document.body.clientWidth / 2),
      );
    });
const dialog = (page: Page) => page.locator("dialog.detail");
const title = (page: Page) => page.locator("#detail-title");

test.beforeEach(({ page }) => quiet(page));

for (const width of [320, 360, 375, 430, 768, 834, 1024, 1366, 1440, 1920]) {
  test(`fits ${width}px in both languages`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 1024 ? 800 : 900 });
    for (const path of ["/", "/fr"]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await page
        .getByRole("button", { name: /Show all|Tout afficher/ })
        .click();
      const problems = await page.evaluate(() => {
        const found: string[] = [];
        if (document.documentElement.scrollWidth > innerWidth)
          found.push("la page défile sur le côté");
        const texts =
          "h1 .line > span, h2, h3, .hero-role > *, .bar a, .bar button, .button:not(.is-liquid), .is-liquid > span, .contact-mail, .path-where, .other-name";
        for (const el of document.querySelectorAll<HTMLElement>(texts)) {
          const range = document.createRange();
          range.selectNodeContents(el);
          const box = range.getBoundingClientRect();
          // Dans la galerie, un nom se compare à sa propre carte.
          const own = el.closest(".project")?.getBoundingClientRect();
          const left = own?.left ?? 0;
          const right = own?.right ?? innerWidth;
          if (box.width && (box.right > right + 1 || box.left < left - 6))
            found.push(`${el.className || el.tagName}: ${el.textContent}`);
        }
        return found;
      });
      expect(problems, path).toEqual([]);
    }
  });
}

test("every page is clean: console, status, title, language", async ({
  page,
}) => {
  const logs: string[] = [];
  page.on("console", (message) => {
    if (message.type() !== "log") logs.push(message.text());
  });
  page.on("pageerror", (error) => logs.push(error.message));
  for (const [path, lang] of [
    ["/", "en"],
    ["/fr", "fr"],
  ]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page).toHaveTitle(
      "Johary Manantena | Software Engineer · AI Enthusiast",
    );
    await expect(page.locator("h1")).toHaveText("Johary Manantena");
    await scrollTo(page, 99999);
  }
  expect(logs).toEqual([]);

  const lost = await page.goto("/rien/du/tout");
  expect(lost?.status()).toBe(404);
  await expect(page.getByText("This page doesn’t exist.")).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex",
  );
  await page.getByRole("link", { name: "Retour à l’accueil" }).click();
  await expect(page).toHaveURL(/\/fr$/);
  await expect(page.locator("h1")).toHaveText("Johary Manantena");
  // Seul le statut 404 demandé par le test peut être signalé.
  expect(logs.filter((text) => !text.includes("404"))).toEqual([]);
});

test("the content follows the brief: order, one main action, banned words", async ({
  page,
}) => {
  for (const path of ["/", "/fr"]) {
    const html = await (await page.request.get(path)).text();
    const text = html.replace(/(href|src|srcset|content)="https?:[^"]*"/g, "");
    expect(text).not.toMatch(
      /full[\s-]?stack|UI\s?\/\s?UX|big data|30\s?%|ERPNext|DayByDay|Cryptomoney/i,
    );
    expect(html).toContain("AI Enthusiast");
    // Aucun numéro : ni lien, ni texte, ni données structurées.
    expect(html).not.toMatch(/tel:|telephone|\+?261[\s.]?\d{2}/i);
    await page.goto(path);
    expect(
      await page
        .locator("main > section")
        .evaluateAll((all) => all.map((section) => section.id)),
    ).toEqual(["accueil", "projets", "apropos", "competences", "contact"]);
    // Les dates confirmées par Johary, et le master au-dessus de la licence.
    await expect(page.locator(".path li")).toHaveText(
      path === "/fr"
        ? [
            /^Depuis avr\. 2026.*BeautyBay/,
            /^Janv\. à mars 2026Levitation/,
            /^Sept\. à déc\. 2025Konecta Madagascar/,
            /^En coursESTIA, en ligneMaster BIHAR$/,
            /^2022 à 2025IT-UniversityLicence/,
          ]
        : [
            /^Since Apr 2026.*BeautyBay/,
            /^Jan to Mar 2026Levitation/,
            /^Sep to Dec 2025Konecta Madagascar/,
            /^In progressESTIA, onlineMaster’s BIHAR$/,
            /^2022 to 2025IT-UniversityBachelor/,
          ],
    );
    await page.goto(`${path}#konecta`);
    await expect(dialog(page)).toContainText(
      path === "/fr"
        ? "de septembre à décembre 2025"
        : "September to December 2025",
    );
    await expect(page.locator(".hero .button")).toHaveCount(1);
  }
});

test("the security policy blocks injected scripts, not the site or its analytics", async ({
  page,
}) => {
  const refused: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text()))
      refused.push(message.text());
  });
  // Aucune mesure réelle ne part : Google est remplacé par un script vide.
  let asked = 0;
  await page.route(/googletagmanager\.com/, (route) => {
    asked++;
    return route.fulfill({ contentType: "text/javascript", body: "" });
  });
  const response = await page.goto("/fr");
  const policy = response!.headers()["content-security-policy"];
  const scripts = policy.match(/script-src ([^;]+)/)![1];
  expect(scripts).not.toMatch(/unsafe/);
  await expect(page.locator("html")).toHaveClass(/js/);
  expect(asked).toBe(0);
  await page.evaluate(() => {
    localStorage.setItem("cookie-consent", "granted");
  });
  await page.reload();
  await expect.poll(() => asked).toBe(1);
  expect(refused).toEqual([]);

  // Un script glissé dans la page ne s'exécute pas.
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.injected = true";
    document.body.append(script);
    const image = document.createElement("img");
    image.setAttribute("onerror", "window.injected = true");
    image.src = "data:,";
    document.body.append(image);
  });
  await expect.poll(() => refused.length).toBeGreaterThan(0);
  expect(await page.evaluate(() => "injected" in window)).toBe(false);
});

test("no phone number is left in the code or in the built files", () => {
  const files = (folder: string): string[] =>
    readdirSync(folder, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? files(`${folder}/${entry.name}`)
        : [`${folder}/${entry.name}`],
    );
  const texts = ["src", "scripts", "dist"]
    .flatMap(files)
    // Les tracés des logos sont des suites de chiffres, pas des numéros.
    .filter((file) => /\.(tsx?|mjs|html|js|xml|txt|json)$/.test(file));
  expect(texts.length).toBeGreaterThan(40);
  for (const file of texts)
    expect(readFileSync(file, "utf8"), file).not.toMatch(
      /["'`(]tel:|\+261|\b261[\s.]\d{2}[\s.]\d{2}|\b03[2348][\s.]?\d{2}[\s.]?\d{3}[\s.]?\d{2}\b/,
    );
});

test("without JavaScript, or if the site fails to start, all is readable", async ({
  browser,
}) => {
  const visible = async (page: Page) => {
    for (const name of ["BeautyBay", "Levitation", "Konecta"])
      await expect(
        page.getByRole("heading", { name, exact: true }),
      ).toBeVisible();
    expect(
      await page
        .locator(".project")
        .evaluateAll((all) => all.map((el) => getComputedStyle(el).opacity)),
    ).toEqual(["1", "1", "1"]);
    // Les dessins sont complets, et rien ne propose un mouvement absent.
    expect(
      await page.locator(".project .art-details *").evaluateAll((all) =>
        all.every((el) => {
          const { opacity, strokeDashoffset } = getComputedStyle(el);
          return opacity === "1" && parseFloat(strokeDashoffset) === 0;
        }),
      ),
    ).toBe(true);
    await expect(page.locator(".gallery-tools")).toBeHidden();
    await expect(page.locator(".contact-mail")).toBeVisible();
  };
  const off = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
  });
  const plain = await off.newPage();
  await plain.goto("/fr");
  await expect(plain.locator("h1")).toBeVisible();
  await visible(plain);
  await off.close();

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const broken = await context.newPage();
  await broken.route("**/assets/*.js", (route) => route.abort());
  await broken.goto("/fr");
  await broken.waitForTimeout(1800);
  await visible(broken);
  await context.close();
});

/* Le passage du hero aux projets, à une part de sa durée. */
const passage = async (page: Page, part: number) => {
  await scrollTo(page, 0);
  await page.waitForTimeout(100);
  // Par petits pas : un grand saut mène droit à la galerie.
  for (const step of [part / 2, part])
    await page.evaluate((y) => window.scrollTo(0, y * innerHeight), 0.8 * step);
  await page.waitForTimeout(700);
  return page.evaluate(() => {
    const top = (name: string) =>
      document.querySelector(name)!.getBoundingClientRect().top;
    const opacity = (name: string) =>
      Number(getComputedStyle(document.querySelector(name)!).opacity);
    return {
      wave: top(".rise") / innerHeight,
      ground: top(".gallery-plane") / innerHeight,
      photo: top(".hero-figure img"),
      copy: top(".hero h1"),
      shade: opacity(".hero-shade"),
      text: opacity(".hero h1"),
      face: opacity(".hero-figure"),
      // Ce qui reste du bouton, et la place entre lui et la vague.
      button: opacity(".hero .button"),
      gap:
        top(".rise") -
        document.querySelector(".hero .button")!.getBoundingClientRect().bottom,
    };
  });
};
for (const [name, width, height] of [
  ["a computer", 1440, 900],
  ["a phone", 375, 812],
] as const)
  test(`the wave covers the hero, both ways, on ${name}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/fr");
    const rest = await passage(page, 0);
    expect(rest.wave).toBeGreaterThanOrEqual(1);
    expect(rest.shade).toBe(0);
    expect(rest.text).toBe(1);
    expect(rest.face).toBe(1);
    // Le métier et le bouton ont disparu avant que la vague ne les touche.
    for (const part of [0.08, 0.16, 0.2, 0.25, 0.3]) {
      const { button, gap } = await passage(page, part);
      if (button > 0.01) expect(gap, `à ${part}`).toBeGreaterThan(0);
    }
    // Le portrait ne bouge pas avant que la vague n'atteigne les épaules.
    const early = await passage(page, 0.3);
    expect(early.photo).toBeCloseTo(rest.photo, 0);
    expect(early.face).toBe(1);
    const middle = await passage(page, width < 1024 ? 0.6 : 0.5);
    // Au cou, il est descendu un peu et presque invisible.
    expect(middle.photo).toBeGreaterThan(rest.photo + 20);
    expect(middle.face).toBeLessThan(0.1);
    expect(middle.copy).toBeLessThan(rest.copy - 40);
    expect(middle.shade).toBeCloseTo(0.45, 2);
    expect(middle.text).toBeLessThan(0.05);
    expect(middle.wave).toBeGreaterThan(0.3);
    expect(middle.wave).toBeLessThan(0.7);
    // Le menu reste devant, et cliquable.
    const logo = page.locator(".bar-home");
    expect(
      await logo.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(box.left + 9, box.top + box.height / 2),
        );
      }),
    ).toBe(true);
    const end = await passage(page, 1);
    expect(end.ground).toBeCloseTo(0, 2);
    expect(await passage(page, 0)).toEqual(rest);

    // Le lien du menu mène à la galerie en place, tout de suite.
    if (width < 1024)
      await page.getByRole("button", { name: "Ouvrir le menu" }).click();
    await page.locator('a[href="#projets"]:visible').first().click();
    await page.waitForTimeout(120);
    const arrived = await page.evaluate(() => ({
      ground: document.querySelector(".gallery-plane")!.getBoundingClientRect()
        .top,
      title: document.querySelector("#projects-title")!.getBoundingClientRect()
        .top,
      bar: document.querySelector(".bar")!.getBoundingClientRect().bottom,
    }));
    expect(Math.abs(arrived.ground)).toBeLessThan(2);
    expect(arrived.title).toBeGreaterThan(arrived.bar);
    await expect(current(page)).toHaveText("BeautyBay");
    // Revenir au bouton du hero au clavier remontre le hero.
    await page.locator(".gallery-tools button").first().focus();
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator(".hero .button")).toBeFocused();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  });

test("the cards open as a fan and end exactly in the gallery", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  const cards = () =>
    page.locator(".project-card").evaluateAll((all) =>
      all.map((el) => {
        const { a, b, e } = new DOMMatrix(getComputedStyle(el).transform);
        return {
          x: e,
          turn: (Math.atan2(b, a) * 180) / Math.PI,
          size: Math.hypot(a, b),
        };
      }),
    );
  await passage(page, 0.3);
  const pack = await cards();
  // Empilées : même place, inclinaisons différentes, BeautyBay devant.
  expect(pack.map((card) => Math.round(card.x))).toEqual([0, 0, 0]);
  expect(pack[0].turn).toBeLessThan(pack[1].turn);
  expect(pack[1].turn).toBeLessThan(pack[2].turn);
  let before = pack[1].x;
  for (const part of [0.5, 0.7, 0.85]) {
    await passage(page, part);
    const [, second, third] = await cards();
    expect(second.x).toBeGreaterThan(before);
    expect(third.x).toBeGreaterThan(second.x);
    before = second.x;
  }
  await passage(page, 1);
  const open = await cards();
  await scrollTo(page, await galleryTop(page, 0));
  await page.waitForTimeout(500);
  expect(await cards()).toEqual(open);
  expect(open[0]).toEqual({ x: 0, turn: 0, size: 1 });
  expect(await offCentre(page, 0)).toBe(0);
});

test("the gallery follows the scroll, both ways, one name at a time", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  const names = ["BeautyBay", "Levitation", "Konecta"];
  for (const step of [0, 1, 2, 1, 0]) {
    await scrollTo(page, await galleryTop(page, step));
    await expect(current(page)).toHaveText(names[step]);
    await expect(page.locator(".gallery-count")).toHaveText(`${step + 1} / 3`);
    await expect.poll(() => offCentre(page, step)).toBe(0);
    await expect(page.locator(".project").nth(step)).toHaveAttribute(
      "data-seen",
      "",
    );
  }
  const card = await page.locator(".project-card").first().boundingBox();
  expect(card!.width / 1440).toBeCloseTo(0.58, 2);

  // Pendant un glissement : jamais deux noms, et aucun texte sur une carte.
  const from = await galleryTop(page, 0);
  const to = await galleryTop(page, 1);
  let last = 1;
  for (let i = 0; i <= 20; i++) {
    await scrollTo(page, from + ((to - from) * i) / 20);
    await page.waitForTimeout(60);
    const seen = await page.evaluate(() => {
      const shown = [...document.querySelectorAll(".project h3")].filter(
        (el) => {
          const box = el.getBoundingClientRect();
          const text = el.firstElementChild!.getBoundingClientRect();
          return text.top < box.bottom - 1 && text.bottom > box.top + 1;
        },
      );
      return {
        names: shown.length,
        left: document.querySelector(".project-card")!.getBoundingClientRect()
          .left,
      };
    });
    expect(seen.names).toBeLessThan(2);
    // Le mouvement est continu : aucune carte ne saute.
    if (i) expect(Math.abs(seen.left - last)).toBeLessThan(260);
    last = seen.left;
  }
});

test("the gallery answers to arrows, buttons and dragging", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  await scrollTo(page, await galleryTop(page, 0));
  const next = page.getByRole("button", { name: "Projet suivant" });
  const previous = page.getByRole("button", { name: "Projet précédent" });
  await expect(previous).toHaveAttribute("aria-disabled", "true");

  await page.keyboard.press("ArrowRight");
  await expect(current(page)).toHaveText("Levitation");
  await expect.poll(() => offCentre(page, 1)).toBe(0);
  await expect(page.locator(".gallery-said")).toHaveText("Levitation");
  await next.click();
  await expect(current(page)).toHaveText("Konecta");
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await expect.poll(() => offCentre(page, 2)).toBe(0);
  await page.keyboard.press("ArrowLeft");
  await expect(current(page)).toHaveText("Levitation");
  await expect.poll(() => offCentre(page, 1)).toBe(0);

  // Glisser : un geste court passe au projet d'à côté, sans rien ouvrir.
  await page.mouse.move(720, 400);
  await page.mouse.down();
  await page.mouse.move(960, 400, { steps: 6 });
  await page.mouse.up();
  await expect(current(page)).toHaveText("BeautyBay");
  await expect.poll(() => offCentre(page, 0)).toBe(0);
  await expect(dialog(page)).toBeHidden();
  // Cliquer la voisine l'amène au centre.
  await page.mouse.click(1380, 420);
  await expect(current(page)).toHaveText("Levitation");
  await expect(dialog(page)).toBeHidden();
});

test("the keyboard reaches each project, seen and not covered", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const links = page.locator(".project .text-link");
  await page.locator(".hero .button").focus();
  // D'abord les deux boutons de la galerie.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  for (let step = 0; step < 3; step++) {
    await page.keyboard.press("Tab");
    await expect(links.nth(step)).toBeFocused();
    await page.waitForTimeout(600);
    expect(
      await links.nth(step).evaluate((el) => {
        const box = el.getBoundingClientRect();
        const top = document.elementFromPoint(
          box.left + 10,
          box.top + box.height / 2,
        );
        return el.contains(top) && getComputedStyle(el).outlineStyle;
      }),
    ).toBe("solid");
  }
  await page.keyboard.press("Shift+Tab");
  await expect(current(page)).toHaveText("Levitation");
});

test("cards move as images; the details play once their card arrives", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  await expect(page.locator(".gallery")).toHaveAttribute("data-shots", "");
  // Le fond est toujours une image, en mouvement comme à l'arrêt.
  const base = page.locator(".gallery .art-base:visible");
  const live = page.locator(".project[data-live]");
  const second = page.locator(".project").nth(1);
  await scrollTo(page, await galleryTop(page, 0));
  await expect(live).toHaveCount(1);
  await expect(live).toHaveCount(0);
  await expect(base).toHaveCount(0);

  // En plein glissement, la carte suivante attend d'être au centre.
  const from = await galleryTop(page, 0);
  const to = await galleryTop(page, 1);
  for (let i = 2; i < 9; i++) {
    await scrollTo(page, from + ((to - from) * i) / 10);
    await page.waitForTimeout(40);
    await expect(live).toHaveCount(0);
  }
  await scrollTo(page, to);
  await expect(second).toHaveAttribute("data-live", "");
  await expect(base).toHaveCount(0);
  await expect(second).not.toHaveAttribute("data-live", "");
  await expect(second.locator(".art-note")).toHaveCSS("opacity", "1");
  // Chaque image existe, dans les deux langues.
  for (const lang of ["/", "/fr"]) {
    await page.goto(lang);
    await expect(page.locator(".gallery")).toHaveAttribute("data-shots", "");
    await expect(page.locator(".shot img")).toHaveCount(6);
  }
  // Hors écran, plus rien ne tourne : ni le hero, ni les cartes, ni les vagues.
  await page.evaluate(() =>
    document.getElementById("apropos")!.scrollIntoView(),
  );
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document.getAnimations().filter((animation) => {
            const { target } = animation.effect as KeyframeEffect;
            return (
              animation.playState === "running" &&
              target!.closest(".hero, .gallery")
            );
          }).length,
      ),
    )
    .toBe(0);
});

test("each drawing starts at once and is soon complete, both ways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  const wait = (step: number) =>
    page
      .locator(".project")
      .nth(step)
      .evaluate(
        (el) =>
          new Promise<number[]>((done) => {
            const start = performance.now();
            const times: number[] = [];
            const look = () => {
              const live = el.hasAttribute("data-live");
              if (live === (times.length === 0))
                times.push(performance.now() - start);
              if (times.length === 2 || performance.now() - start > 3000)
                done(times);
              else requestAnimationFrame(look);
            };
            look();
          }),
      );
  // Les délais visés sont 0,3 et 1,5 s ; la marge couvre une machine chargée.
  const check = (times: number[]) => {
    expect(times).toHaveLength(2);
    expect(times[0]).toBeLessThan(500);
    expect(times[1]).toBeLessThan(1900);
  };
  for (const step of [0, 1, 2]) {
    await scrollTo(page, await galleryTop(page, step));
    check(await wait(step));
  }
  // Retour, depuis le bas de la page : la page rechargée n'a rien joué.
  await page.goto("/fr#apropos");
  await page.reload();
  for (const step of [2, 1, 0]) {
    await scrollTo(page, await galleryTop(page, step));
    check(await wait(step));
  }
  // Traversée sans arrêt : aucun dessin ne reste vide.
  await page.goto("/fr");
  const from = await galleryTop(page, 0);
  const to = await galleryTop(page, 2);
  for (let i = 0; i <= 12; i++) {
    await scrollTo(page, from + ((to - from) * i) / 12);
    await page.waitForTimeout(16);
  }
  await expect(page.locator(".project[data-seen]")).toHaveCount(3);
});

test("on a phone the cards are swiped, the next one shows", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/fr");
  const cards = page.locator(".project-card");
  await cards.first().scrollIntoViewIfNeeded();
  const [first, second] = [
    await cards.first().boundingBox(),
    await cards.nth(1).boundingBox(),
  ];
  expect(first!.x).toBe(20);
  expect(second!.x).toBeLessThan(375 - 15);
  await expect(cards.first()).toHaveCSS("transform", "none");
  await page.locator(".gallery ol").evaluate((el) => el.scrollTo(700, 0));
  await expect(page.locator(".gallery-count")).toHaveText("3 / 3");
  await page.getByRole("button", { name: "Projet précédent" }).click();
  await expect(page.locator(".gallery-count")).toHaveText("2 / 3");
  await expect(page.locator(".project").nth(1)).toHaveAttribute(
    "data-seen",
    "",
  );
});

test("reduced motion: the projects are one under the other", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const boxes = await page
    .locator(".project")
    .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().toJSON()));
  expect(boxes[1].top).toBeGreaterThan(boxes[0].bottom);
  expect(boxes[2].top).toBeGreaterThan(boxes[1].bottom);
  // Une simple séparation entre le hero et les projets, qui ne bouge pas.
  const [hero, wave, heading] = await Promise.all(
    [".hero", ".rise", "#projects-title"].map((name) =>
      page.locator(name).boundingBox(),
    ),
  );
  expect(wave!.y).toBeCloseTo(hero!.y + hero!.height, 0);
  expect(heading!.y).toBeGreaterThan(wave!.y + wave!.height);
  await expect(page.locator(".gallery-tools")).toBeHidden();
  await expect(page.locator(".project .a-shuttle")).toHaveCSS(
    "transform",
    "none",
  );
});

test("a project opens with its address, browses and closes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  await scrollTo(page, await galleryTop(page, 1));
  const link = page.getByRole("link", { name: "Voir le projet Levitation" });
  await expect(current(page)).toHaveText("Levitation");
  const before = await page.evaluate(() => scrollY);
  await link.click();
  await expect(title(page)).toHaveText("Levitation");
  await expect(page).toHaveURL(/\/fr#levitation$/);
  await expect(dialog(page)).toContainText("Développeur frontend");
  await expect(dialog(page)).toContainText("Illustration, pas une capture");

  await dialog(page).getByRole("button", { name: "Suivant" }).click();
  await expect(title(page)).toHaveText("Konecta");
  await expect(page).toHaveURL(/#konecta$/);
  await dialog(page).getByRole("button", { name: "Suivant" }).click();
  await expect(title(page)).toHaveText("BeautyBay");
  await dialog(page).getByRole("button", { name: "Précédent" }).click();
  await expect(title(page)).toHaveText("Konecta");

  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await expect(page).toHaveURL(/\/fr$/);
  expect(Math.abs((await page.evaluate(() => scrollY)) - before)).toBeLessThan(
    3,
  );
  await expect(link).toBeFocused();

  // Bouton retour, puis suivant, du navigateur.
  await link.click();
  await expect(dialog(page)).toBeVisible();
  await page.goBack();
  await expect(dialog(page)).toBeHidden();
  await page.goForward();
  await expect(title(page)).toHaveText("Levitation");

  // Arrivée directe par un lien envoyé : ouvert tout de suite, puis fermé.
  await page.goto("about:blank");
  await page.goto("/fr#konecta");
  await expect(title(page)).toHaveText("Konecta");
  await dialog(page).getByRole("button", { name: "Fermer" }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page).toHaveURL(/#projets$/);
});

test("contact opens under the sweep and focuses its title", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  // Le site a démarré, et le bouton a fini d'arriver.
  await expect(page.locator("html")).toHaveAttribute("data-zone", "hero");
  await page
    .locator(".hero .button")
    .evaluate((el) =>
      Promise.all(el.getAnimations().map((animation) => animation.finished)),
    );
  // Le balayage dure 0,6 s : on le note au passage, sur une machine chargée le
  // chercher après le clic arrive trop tard.
  await page.evaluate(() => {
    const seen = new MutationObserver(() => {
      if (document.querySelector(".sweep"))
        document.documentElement.dataset.swept = "";
    });
    seen.observe(document.body, { childList: true, subtree: true });
  });
  await page.locator(".hero .button").click();
  await expect(page.locator("html")).toHaveAttribute("data-swept", "");
  await expect(page.locator("#contact-title")).toBeFocused();
  await expect(page.locator(".sweep")).toHaveCount(0);
  await expect(page).toHaveURL(/#contact$/);
  // Toute la section tient sous la barre, du titre aux profils.
  await expect(page.locator("#contact-title")).toBeInViewport({ ratio: 1 });
  await expect(page.locator(".contact-actions")).toBeInViewport({ ratio: 1 });
  await page.goBack();
  await expect(page.locator("html")).toHaveAttribute("data-zone", "hero");
  // Arrivée directe.
  await page.goto("about:blank");
  await page.goto("/#contact");
  await expect(page.locator("#contact-title")).toBeInViewport();
});

/* Durées écrites dans les animations : l'horloge dépendrait de la machine. */
const phasesOf = (page: Page, selector: string) =>
  page.evaluate(async (target) => {
    const ends: Record<string, number> = {};
    const play = Element.prototype.animate;
    let phase = 0;
    Element.prototype.animate = function (frames, options) {
      const animation = play.call(this, frames, options);
      // Les animations d'une même phase partent ensemble.
      if (!(phase in ends)) queueMicrotask(() => phase++);
      const end = Number(animation.effect!.getComputedTiming().endTime);
      ends[phase] = Math.max(ends[phase] ?? 0, end);
      return animation;
    };
    document.querySelector<HTMLElement>(target)!.click();
    await new Promise((done) => setTimeout(done, 1200));
    Element.prototype.animate = play;
    return Object.values(ends);
  }, selector);

test("a sweep lasts 0.6 s at most; quick clicks all count", async ({
  page,
}) => {
  await page.goto("/fr");
  await expect(page.locator("html")).toHaveAttribute("data-zone", "hero");
  const phases = await phasesOf(page, ".hero .button");
  expect(phases).toHaveLength(2);
  expect(phases[0] + phases[1]).toBeLessThanOrEqual(600);
  await page.goBack();
  await page.evaluate(() => {
    document.querySelector<HTMLElement>(".language")!.click();
    document.querySelector<HTMLElement>(".hero .button")!.click();
  });
  await expect(page.locator("#contact-title")).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page).toHaveURL(/\/#contact$/);
});

for (const [width, height, place] of [
  [1440, 900, "#accueil"],
  [1440, 900, "#projets"],
  [1440, 900, "#apropos"],
  [768, 1024, "#apropos"],
  [375, 812, "#competences"],
  [375, 812, "#contact"],
] as const)
  test(`language slides in 0.3 s and nothing moves, ${place} at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/fr${place}`);
    await expect(page.locator("html")).toHaveAttribute("data-zone", /./);
    await page.waitForTimeout(400);
    const first = () =>
      page.evaluate((id) => {
        const el = document.querySelector(`${id} :is(h1, h2)`)!;
        return Math.round(el.getBoundingClientRect().top);
      }, place);
    const before = await first();
    const phases = await phasesOf(page, ".language");
    expect(phases).toHaveLength(2);
    expect(phases[0] + phases[1]).toBeLessThanOrEqual(300);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".sweep")).toHaveCount(0);
    expect(Math.abs((await first()) - before)).toBeLessThanOrEqual(1);
    // Rien ne reste masqué ni décalé.
    expect(
      await page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(({ effect }) =>
              (effect as KeyframeEffect)
                .getKeyframes()
                .some((frame) => "clipPath" in frame),
            ).length,
      ),
    ).toBe(0);
    // Deux clics d'affilée demandent la même langue ; un troisième revient.
    await page.evaluate(() => {
      const link = document.querySelector<HTMLElement>(".language")!;
      link.click();
      link.click();
    });
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await page.waitForTimeout(500);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  });

test("a project name is never cut, wherever the page stops", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  // L'entrée, puis les deux glissements, sans oublier l'entre-deux.
  for (const at of [
    0.7, 0.85, 0.95, 1.1, 1.25, 1.4, 1.5, 1.7, 2.35, 2.55, 2.9,
  ]) {
    await page.evaluate((screens) => {
      const gallery = document.querySelector(".gallery")!;
      const top = gallery.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + screens * innerHeight, behavior: "instant" });
    }, at);
    await page.waitForTimeout(1100);
    const names = await page.locator(".project h3").evaluateAll((all) =>
      all.map((el) => {
        const box = el.getBoundingClientRect();
        const text = el.firstElementChild!.getBoundingClientRect();
        if (text.top >= box.bottom - 1 || text.bottom <= box.top + 1) return 0;
        return text.top >= box.top - 1 && text.bottom <= box.bottom + 1
          ? 1
          : -1;
      }),
    );
    expect(names, `at ${at}`).not.toContain(-1);
    expect(
      names.filter((name) => name === 1).length,
      `at ${at}`,
    ).toBeLessThanOrEqual(1);
    if (at >= 0.95) expect(names, `at ${at}`).toContain(1);
  }
});

test("the lemon dot goes down the path and lights the line it stops at", async ({
  page,
}) => {
  for (const [width, height] of [
    [1440, 900],
    [768, 1024],
    [375, 812],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/fr");
    await expect(page.locator("html")).toHaveAttribute("data-zone", "hero");
    const stops: number[] = [];
    for (const part of [0.85, 0.12, 0.85]) {
      await page.evaluate((k) => {
        const path = document.querySelector(".path")!.getBoundingClientRect();
        scrollTo({
          top: path.top + scrollY - k * innerHeight,
          behavior: "instant",
        });
      }, part);
      await page.waitForTimeout(900);
      const seen = await page.evaluate(() => {
        const dot = document
          .querySelector(".path-dot")!
          .getBoundingClientRect();
        const lines = [...document.querySelectorAll(".path li")];
        const lit = lines.filter((line) => line.hasAttribute("data-lit"));
        const box = lit[0].getBoundingClientRect();
        return {
          lit: lit.length,
          index: lines.indexOf(lit[0]),
          off: Math.abs(
            (dot.top + dot.bottom) / 2 - (box.top + box.bottom) / 2,
          ),
        };
      });
      expect(seen.lit).toBe(1);
      expect(seen.off).toBeLessThan(2);
      stops.push(seen.index);
    }
    expect(stops).toEqual([0, 4, 0]);
  }
});

test("the CV button waits for the two files", async ({ page }) => {
  const ready = ["fr", "en"].every((lang) =>
    existsSync(`public/cv/johary-manantena-${lang}.pdf`),
  );
  for (const [path, lang] of [
    ["/fr", "fr"],
    ["/", "en"],
  ]) {
    await page.goto(path);
    const link = page.locator(".path-cv");
    if (!ready) await expect(link).toHaveCount(0);
    else {
      const href = `/cv/johary-manantena-${lang}.pdf`;
      await expect(link).toHaveAttribute("href", href);
      expect((await page.request.get(href)).status()).toBe(200);
    }
  }
});

test("changing language keeps the place", async ({ page }) => {
  await page.goto("/fr");
  const mail = page.locator(".contact-mail");
  await mail.scrollIntoViewIfNeeded();
  await page.locator(".language").click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("#contact-title")).toHaveText("Let’s talk.");
  await expect(mail).toBeInViewport();
  await page.goBack();
  await expect(page.locator("#contact-title")).toHaveText("Parlons-en.");
});

test("the phone menu traps focus and leads to the section", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/fr");
  const open = page.getByRole("button", { name: "Ouvrir le menu" });
  const menu = page.locator("dialog.menu");
  await open.click();
  await expect(menu).toBeVisible();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(
        () =>
          document.activeElement === document.body ||
          Boolean(document.activeElement?.closest("dialog.menu")),
      ),
    ).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(open).toBeFocused();
  await open.click();
  await menu.getByRole("link", { name: "À propos" }).click();
  await expect(menu).toBeHidden();
  await expect(page.locator("#about-title")).toBeFocused();
  await expect(page.locator("#about-title")).toBeInViewport();
  await open.click();
  await menu.getByRole("link", { name: "Me contacter" }).click();
  await expect(page.locator("#contact-title")).toBeFocused();
});

test("other projects: five, then all, with a preview under the mouse", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  const rows = page.locator(".others li:visible");
  await expect(rows).toHaveCount(5);
  await page.getByRole("button", { name: "Tout afficher" }).click();
  await expect(rows).toHaveCount(12);
  await page.getByRole("button", { name: "Réduire" }).click();
  await expect(rows).toHaveCount(5);
  await rows.first().scrollIntoViewIfNeeded();
  await rows.first().hover();
  await expect(page.locator(".preview")).toHaveAttribute("data-on", "");
  await expect(page.locator(".preview > div:not([hidden])")).toHaveCount(1);
  await page.mouse.move(20, 20);
  await expect(page.locator(".preview")).not.toHaveAttribute("data-on", "");
});

test("the logos: sixteen names read once, all files load", async ({ page }) => {
  for (const [width, rows] of [
    [375, 1],
    [768, 2],
    [1440, 2],
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/fr");
    await page.locator(".band").scrollIntoViewIfNeeded();
    await expect(page.locator(".band ul:visible")).toHaveCount(rows);
    const names = await page
      .locator(".tech:not([aria-hidden]):visible .tech-name")
      .allTextContents();
    expect(new Set(names).size).toBe(16);
    expect(names).toHaveLength(16);
    await expect
      .poll(() =>
        page
          .locator(".tech:not([aria-hidden]):visible img")
          .evaluateAll((all) =>
            all.every((el) => (el as HTMLImageElement).naturalWidth > 0),
          ),
      )
      .toBe(true);
    // La boucle avance d'exactement une liste, et couvre toujours l'écran.
    const loop = await page
      .locator(".band ul:visible")
      .first()
      .evaluate((list) => {
        const shown = [...list.children].filter(
          (el) => el.getBoundingClientRect().width,
        );
        const name = shown[0].textContent;
        const again = shown.findIndex(
          (el, index) => index && el.textContent === name,
        );
        const left = (el: Element) => el.getBoundingClientRect().left;
        const box = getComputedStyle(list);
        const probe = document.createElement("i");
        probe.style.cssText = `position:absolute;width:calc(${box.getPropertyValue("--count")} * (${box.getPropertyValue("--case")} + ${box.getPropertyValue("--gap")}))`;
        document.body.append(probe);
        const move = probe.getBoundingClientRect().width;
        probe.remove();
        return {
          period: left(shown[again]) - left(shown[0]),
          move,
          spare: list.scrollWidth - move - innerWidth,
        };
      });
    expect(Math.abs(loop.period - loop.move)).toBeLessThan(0.5);
    expect(loop.spare).toBeGreaterThan(0);
  }
});

test("the logos stop on hover, focus and with the button", async ({ page }) => {
  await page.goto("/fr");
  const rate = (row: number) =>
    page
      .locator(".band ul")
      .nth(row)
      .evaluate((list) => list.getAnimations()[0].playbackRate);
  const button = (name: string) => page.getByRole("button", { name });
  await page.locator(".band").scrollIntoViewIfNeeded();
  await page.mouse.move(5, 5);
  await expect.poll(() => rate(0)).toBe(1);
  await page.locator(".band-row").first().locator("li").nth(3).hover({
    force: true,
  });
  await expect.poll(() => rate(0)).toBe(0);
  expect(await rate(1)).toBe(1);
  await page.mouse.move(5, 5);
  await expect.poll(() => rate(0)).toBe(1);
  // Au clavier : le focus met en pause, Entrée garde la pause, puis relance.
  await page.locator(".bar a").first().focus();
  await page.keyboard.press("Tab");
  await button("Mettre en pause").focus();
  await expect.poll(() => rate(1)).toBe(0);
  await page.keyboard.press("Enter");
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await expect(button("Relancer")).toBeVisible();
  expect(await rate(0)).toBe(0);
  await button("Relancer").click();
  await expect.poll(() => rate(0)).toBe(1);
  // Hors de l'écran, tout est arrêté.
  await scrollTo(page, 0);
  await expect(page.locator(".band")).toHaveAttribute("data-offscreen", "");
  await expect(page.locator(".band ul").first()).toHaveCSS(
    "animation-play-state",
    "paused",
  );
});

test("the wave into contact: no seam, stops with the button and off screen", async ({
  page,
}) => {
  await page.goto("/fr");
  for (const [width, height, zoom] of [
    [375, 812, 1],
    [1440, 900, 1],
    [1440, 900, 1.1],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/fr");
    await page.evaluate((value) => {
      document.documentElement.style.zoom = String(value);
      const contact = document.querySelector("#contact")!;
      window.scrollBy({
        top: contact.getBoundingClientRect().top - innerHeight * 0.55,
        behavior: "instant",
      });
    }, zoom);
    await page.waitForTimeout(700);
    const joint = await page
      .locator("#contact")
      .evaluate((el) => Math.round(el.getBoundingClientRect().top));
    // Une seule couleur dans la bande qui chevauche la jonction.
    const strip = await page.screenshot({
      clip: { x: 0, y: joint - 3, width, height: 6 },
    });
    const colors = await page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const pixels = new Uint32Array(
        context.getImageData(0, 0, image.width, image.height).data.buffer,
      );
      return new Set(pixels).size;
    }, strip.toString("base64"));
    expect(colors, `${width} zoom ${zoom}`).toBe(1);
  }
  await page.evaluate(() => {
    document.documentElement.style.zoom = "";
  });
  const wave = page.locator(".is-contact .is-back");
  await page.locator(".waves.is-contact").scrollIntoViewIfNeeded();
  await expect(wave).toHaveCSS("animation-play-state", "running");
  await page.getByRole("button", { name: "Mettre en pause" }).click();
  await expect(wave).toHaveCSS("animation-play-state", "paused");
  await page.getByRole("button", { name: "Relancer" }).click();
  await scrollTo(page, 0);
  await expect(page.locator(".waves.is-contact")).toHaveAttribute(
    "data-offscreen",
    "",
  );
  await expect(wave).toHaveCSS("animation-play-state", "paused");
  // Le logo est clair sur forêt, forêt sur citron.
  const ink = page.locator(".bar-home .logo path").last();
  await expect(ink).toHaveCSS("stroke", "rgb(212, 242, 74)");
  // Écran bas : la section passe sous la barre, qui prend sa couleur.
  await page.setViewportSize({ width: 1024, height: 500 });
  await page.goto("/fr#contact");
  await expect(ink).toHaveCSS("stroke", "rgb(15, 42, 34)");
});

for (const [path, write, subject, copy, copied] of [
  [
    "/fr",
    "M’écrire",
    "Contact depuis votre portfolio",
    "Copier l’adresse",
    "Adresse copiée",
  ],
  [
    "/",
    "Email me",
    "Contact from your portfolio",
    "Copy address",
    "Address copied",
  ],
])
  test(`contact on ${path}: a ready email, an address to copy, the profiles`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`${path}#contact`);
    await expect(page.locator("html")).toHaveAttribute("data-zone", /./);
    const contact = page.locator("#contact");
    const mail = contact.locator(".contact-mail");
    const address = (await mail.textContent())!;
    expect(address).toMatch(/^[^@\s]+@[^@\s]+$/);
    const button = contact.getByRole("link", { name: write, exact: true });
    for (const link of [mail, button]) {
      const url = new URL((await link.getAttribute("href"))!);
      expect(url.protocol + url.pathname).toBe(`mailto:${address}`);
      expect(url.searchParams.get("subject")).toBe(subject);
    }
    // Au clavier, dans l'ordre de lecture.
    await page.locator("#contact-title").focus();
    for (const name of [address, write, copy, "LinkedIn", "GitHub"]) {
      await page.keyboard.press("Tab");
      await expect(page.locator(":focus")).toContainText(name);
    }
    const profiles = contact.locator("li a");
    await expect(profiles).toHaveCount(2);
    for (const [i, start] of [
      "https://www.linkedin.com/in/",
      "https://github.com/",
    ].entries()) {
      const link = profiles.nth(i);
      expect(await link.getAttribute("href")).toContain(start);
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", /noopener/);
    }
    // La confirmation se lit, s'annonce, puis s'efface sans rien déplacer.
    const button2 = contact.locator(".contact-copy");
    await expect(button2).toHaveAccessibleName(copy);
    const before = await button2.boundingBox();
    await button2.click();
    await expect(button2).toHaveAccessibleName(copied);
    await expect(contact.getByRole("status")).toHaveText(copied);
    expect(await button2.boundingBox()).toEqual(before);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      address,
    );
    await expect(button2).toHaveAccessibleName(copy);
    await expect(contact.getByRole("status")).toHaveText("");
    // Copie refusée : l'adresse est sélectionnée.
    await page.evaluate(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error("no"));
    });
    await button2.click();
    await expect
      .poll(() => page.evaluate(() => String(getSelection())))
      .toBe(address);
    await expect(button2).toHaveAccessibleName(copy);
  });

test("contact is shorter than the screen and leaves no void", async ({
  page,
}) => {
  for (const [width, height] of [
    [375, 812],
    [768, 1024],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/fr");
    const { tall, gaps, mail } = await page.evaluate(() => {
      const box = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect();
      const section = box("#contact");
      const title = box("#contact-title");
      const line = box(".contact-line");
      const actions = box(".contact-actions");
      return {
        tall: section.height,
        gaps: [
          title.top - section.top,
          line.top - title.bottom,
          section.bottom - actions.bottom,
        ],
        mail: box(".contact-mail").width / box(".contact .grid").width,
      };
    });
    expect(tall, `${width}`).toBeLessThan(height * 0.8);
    expect(Math.max(...gaps), `${width}`).toBeLessThanOrEqual(80);
    // L'adresse est grande : elle remplit sa colonne.
    expect(mail, `${width}`).toBeGreaterThan(0.6);
  }
  // Même hauteur dans les deux langues : en bas de page, rien ne bouge.
  const heights: number[][] = [];
  for (const path of ["/fr", "/"]) {
    await page.goto(path);
    const all: number[] = [];
    for (const width of [320, 344, 360, 375, 390, 412, 430, 600, 768, 1024]) {
      await page.setViewportSize({ width, height: 800 });
      all.push(
        await page
          .locator("#contact")
          .evaluate((el) => Math.round(el.getBoundingClientRect().height)),
      );
    }
    heights.push(all);
  }
  expect(heights[0]).toEqual(heights[1]);
});

test("a wave fills the email button on hover and focus, never by touch", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr#contact");
  await expect(page.locator("html")).toHaveAttribute("data-zone", /./);
  const button = page.locator(".is-liquid");
  const wave = button.locator(".fill");
  /* Place de la vague dans le bouton : 0, elle attend dessous ; 1, elle le
     couvre jusqu'au-dessus de sa crête. */
  const filled = () =>
    button.evaluate((el) => {
      const inside = el.getBoundingClientRect();
      const water = el.querySelector(".fill")!.getBoundingClientRect();
      if (water.top >= inside.bottom - 2) return 0;
      const crest = (water.height * 46) / 160;
      return water.top + crest <= inside.top + 1 && water.right >= inside.right
        ? 1
        : 0.5;
    });
  expect(await filled()).toBe(0);
  await button.hover();
  await expect.poll(filled).toBe(1);
  await expect(wave).toHaveCSS("transition-duration", "0.5s");
  await page.mouse.move(5, 300);
  await expect.poll(filled).toBe(0);
  await page.locator(".contact-mail").focus();
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await expect.poll(filled).toBe(1);
  // Le texte reste lisible sur les deux verts que la vague fait se croiser.
  const contrasts = await button.evaluate((el) => {
    const light = (color: string) => {
      const [r, g, b] = color
        .match(/[\d.]+/g)!
        .slice(0, 3)
        .map((value) => Number(value) / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const text = light(getComputedStyle(el).color);
    return [
      getComputedStyle(el).backgroundColor,
      getComputedStyle(el.querySelector(".fill")!).fill,
    ].map((ground) => (text + 0.05) / (light(ground) + 0.05));
  });
  expect(Math.min(...contrasts)).toBeGreaterThanOrEqual(4.5);

  const phone = await browser.newContext({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  });
  const other = await phone.newPage();
  await other.goto("/fr#contact");
  await expect(other.locator("html")).toHaveAttribute("data-zone", /./);
  // Le lien ne doit pas ouvrir la messagerie de la machine.
  await other.evaluate(() =>
    document.addEventListener("click", (event) => event.preventDefault()),
  );
  const rest = await other
    .locator(".fill")
    .evaluate((el) => getComputedStyle(el).transform);
  await other.locator(".is-liquid").tap();
  await other.waitForTimeout(600);
  await expect(other.locator(".fill")).toHaveCSS("transform", rest);
  await phone.close();
});

test.describe("opening", () => {
  test.beforeEach(({ page }) =>
    page.addInitScript(() => {
      if (sessionStorage.getItem("seen-by-test")) return;
      sessionStorage.setItem("seen-by-test", "1");
      sessionStorage.removeItem("jm-intro");
    }),
  );
  const playing = /\bintro\b/;
  const html = (page: Page) => page.locator("html");

  test("shows the portrait at once, 1.2 s at most, once", async ({ page }) => {
    await page.goto("/fr", { waitUntil: "commit" });
    await expect(html(page)).toHaveClass(playing);
    const { ends, veil } = await page.evaluate(() => {
      const hero = document.querySelector(".hero")!;
      const image = hero.querySelector(".hero-figure img")!;
      let opacity = 1;
      for (let el: Element | null = image; el; el = el.parentElement)
        opacity *= Number(getComputedStyle(el).opacity);
      return {
        veil: 1 - opacity,
        ends: hero
          .getAnimations({ subtree: true })
          .map((animation) => animation.effect!.getComputedTiming().endTime)
          .filter((end): end is number => typeof end === "number"),
      };
    });
    expect(veil).toBe(0);
    expect(ends.length).toBeGreaterThan(4);
    expect(Math.round(Math.max(...ends))).toBeLessThanOrEqual(1200);
    await expect(html(page)).not.toHaveClass(playing, { timeout: 4000 });
    await page.reload({ waitUntil: "commit" });
    await page.locator(".hero").waitFor();
    await expect(html(page)).not.toHaveClass(playing);
  });

  for (const way of ["click", "Escape", "wheel"])
    test(`is skipped with ${way}`, async ({ page }) => {
      // Le minuteur est coupé : seul le geste peut finir l'ouverture.
      await page.addInitScript(() => {
        const later = window.setTimeout;
        window.setTimeout = ((run: TimerHandler, ms?: number) =>
          ms === 1250 ? 0 : later(run, ms)) as typeof window.setTimeout;
      });
      await page.goto("/fr", { waitUntil: "commit" });
      await page.locator(".hero").waitFor();
      await expect(html(page)).toHaveClass(playing);
      if (way === "click") await page.mouse.click(200, 300);
      else if (way === "Escape") await page.keyboard.press("Escape");
      else await page.mouse.wheel(0, 50);
      await expect(html(page)).not.toHaveClass(playing, { timeout: 1000 });
    });

  test("never plays with a direct link or reduced motion", async ({ page }) => {
    await page.goto("/fr#contact", { waitUntil: "commit" });
    await page.locator("#root").waitFor();
    await expect(html(page)).not.toHaveClass(playing);
    await page.goto("about:blank");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/fr", { waitUntil: "commit" });
    await page.locator("#root").waitFor();
    await expect(html(page)).not.toHaveClass(playing);
  });
});

test("hero: nothing ever covers the face, the button is on screen", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 568],
    [375, 667],
    [375, 812],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1024, 1366],
    [1280, 720],
    [1440, 900],
    [1792, 1120],
    [2560, 1300],
  ]) {
    await page.setViewportSize({ width, height });
    for (const path of ["/", "/fr"]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const problems = await page.evaluate(async () => {
        await Promise.all(
          document
            .querySelector(".hero")!
            .getAnimations({ subtree: true })
            .filter((animation) => animation.timeline === document.timeline)
            .map((animation) => animation.finished),
        );
        const photo = document
          .querySelector(".hero-figure")!
          .getBoundingClientRect();
        // La tête, cheveux et oreilles compris, en parts de la photo.
        const face = {
          left: photo.left + 0.345 * photo.width,
          right: photo.left + 0.745 * photo.width,
          top: photo.top + 0.02 * photo.height,
          bottom: photo.top + 0.337 * photo.height,
        };
        const found: string[] = [];
        if (face.left < 0 || face.right > innerWidth) found.push("coupé");
        for (const el of document.querySelectorAll(
          ".bar, .hero h1 .line > span, .hero-role, .hero-copy .button",
        )) {
          const range = document.createRange();
          range.selectNodeContents(el);
          const box = el.matches(".bar")
            ? el.getBoundingClientRect()
            : range.getBoundingClientRect();
          if (
            box.left < face.right &&
            box.right > face.left &&
            box.top < face.bottom &&
            box.bottom > face.top
          )
            found.push(el.className || el.textContent!);
        }
        const button = document
          .querySelector(".hero-copy .button")!
          .getBoundingClientRect();
        if (button.bottom > innerHeight) found.push("bouton sous le pli");
        return found;
      });
      expect(problems, `${path} ${width}×${height}`).toEqual([]);
    }
  }
});

test("hero: the image stays when WebGL is refused or useless", async ({
  page,
  browser,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/fr");
  // Le site a démarré : avant, personne n'écoute la souris.
  await expect(page.locator("html")).toHaveAttribute("data-zone", "hero");
  const chunk = page.waitForResponse(/relief-.*\.js/);
  await page.mouse.move(300, 300);
  await page.mouse.move(400, 300);
  await chunk;
  await page.waitForTimeout(300);
  await expect(page.locator(".hero-figure canvas")).toHaveCount(0);
  await expect(page.locator(".hero-figure img")).toHaveCSS("opacity", "1");

  // Téléphone : rien n'est téléchargé.
  const phone = await browser.newContext({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
    isMobile: true,
  });
  const other = await phone.newPage();
  const files: string[] = [];
  other.on("request", (request) => files.push(request.url()));
  await other.goto("/fr");
  await other.touchscreen.tap(200, 300);
  await other.waitForTimeout(300);
  expect(files.filter((file) => file.includes("relief"))).toEqual([]);
  await phone.close();
});

test("reduced motion: no sweep, a static list, everything shown", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/fr");
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector(".sweep")) document.title = "sweep";
    }).observe(document.body, { childList: true });
  });
  await page.locator(".hero .button").click();
  await expect(page.locator("#contact-title")).toBeFocused();
  await page.locator(".language").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  expect(await page.title()).not.toBe("sweep");
  await expect(page.locator(".tech:visible")).toHaveCount(16);
  await expect(page.locator(".band ul").first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(page.locator(".band-toggle")).toBeHidden();
  await expect(page.locator(".wave").first()).toHaveCSS(
    "animation-name",
    "none",
  );
});

test.describe("cookies", () => {
  const collect = (page: Page) => {
    const calls: string[] = [];
    page.on("request", (request) => {
      if (/googletagmanager|google-analytics/.test(request.url()))
        calls.push(request.url());
    });
    return calls;
  };
  test.beforeEach(async ({ page }) => {
    await page.route(/googletagmanager|google-analytics/, (route) =>
      route.fulfill({ body: "" }),
    );
    await page.goto("/fr");
    await page.evaluate(() => localStorage.setItem("cookie-consent", "ask"));
  });

  test("nothing is measured before a yes; a no is kept", async ({ page }) => {
    const calls = collect(page);
    await page.reload();
    await expect(page.locator(".cookies")).toBeHidden();
    await page.locator("#apropos").scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Refuser" }).click();
    await expect(page.locator(".cookies")).toHaveCount(0);
    await page.reload();
    await page.locator("#apropos").scrollIntoViewIfNeeded();
    await expect(page.locator(".cookies")).toHaveCount(0);
    expect(calls).toEqual([]);
  });

  test("a yes starts it, and the footer reopens the choice", async ({
    page,
  }) => {
    const calls = collect(page);
    await page.reload();
    await page.locator("#apropos").scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: "Accepter" }).click();
    await expect.poll(() => calls.length).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Cookies" }).click();
    await expect(page.getByRole("button", { name: "Refuser" })).toBeFocused();
    await page.getByRole("button", { name: "Refuser" }).click();
    expect(
      await page.evaluate(() => localStorage.getItem("cookie-consent")),
    ).toBe("denied");
  });

  for (const [width, height] of [
    [375, 812],
    [768, 1024],
    [1024, 768],
    [1440, 900],
  ])
    test(`the choice covers nothing and moves nothing at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const places = () =>
        page.evaluate(() => {
          const right = (el: Element) => el.getBoundingClientRect().right;
          return [
            document.documentElement.scrollHeight,
            ...[...document.querySelectorAll(".bar a, .bar-tools > *")].map(
              right,
            ),
          ];
        });
      for (const path of ["/fr", "/"]) {
        await page.goto(path);
        await expect(page.locator("html")).toHaveAttribute("data-zone", "hero");
        const { seen, covered } = await page.evaluate(async () => {
          const covered = new Set<string>();
          let seen = 0;
          const end = document.documentElement.scrollHeight;
          for (let y = 0; y < end; y += innerHeight / 4) {
            window.scrollTo({ top: y, behavior: "instant" });
            // La barre change de zone à l'image suivante.
            for (let i = 0; i < 3; i++)
              await new Promise((done) => requestAnimationFrame(done));
            const choice = document.querySelector(".cookies")!;
            const box = choice.getBoundingClientRect();
            const bar = document.querySelector(".bar")!;
            if (!box.width || box.bottom < 0 || box.top > innerHeight) continue;
            seen++;
            /* Dans la barre, ce qui passe dessous est déjà caché par elle :
               seul son contenu compte, si le choix ne la dépasse pas. */
            const inBar = bar.contains(choice);
            if (inBar && box.bottom > bar.getBoundingClientRect().bottom)
              covered.add("sort de la barre");
            const walker = document.createTreeWalker(
              inBar ? bar : document.querySelector("#root")!,
              NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
            );
            while (walker.nextNode()) {
              const node = walker.currentNode;
              const el = node instanceof Element ? node : node.parentElement!;
              const counts =
                node instanceof Element
                  ? el.matches("a, button, img")
                  : node.textContent!.trim();
              if (
                !counts ||
                choice.contains(el) ||
                el.closest(".sr-only, .skip-link, dialog") ||
                (!inBar && bar.contains(el))
              )
                continue;
              const range = document.createRange();
              range.selectNode(node);
              for (const rect of range.getClientRects())
                if (
                  rect.width &&
                  rect.left < box.right &&
                  rect.right > box.left &&
                  rect.top < box.bottom &&
                  rect.bottom > box.top
                )
                  covered.add(node.textContent || el.className);
            }
          }
          return { seen, covered: [...covered] };
        });
        expect(seen, path).toBeGreaterThan(1);
        expect(covered, path).toEqual([]);

        // Refuser se voit autant qu'accepter.
        const looks = await page.locator(".cookies button").evaluateAll((all) =>
          all.map((el) => {
            const { color, backgroundColor, borderColor, font, padding } =
              getComputedStyle(el);
            return [
              color,
              backgroundColor,
              borderColor,
              font,
              padding,
              el.clientHeight,
            ];
          }),
        );
        expect(looks).toHaveLength(2);
        expect(looks[0]).toEqual(looks[1]);

        // Répondre ne déplace ni la page ni la barre.
        await page.locator("#apropos").scrollIntoViewIfNeeded();
        const before = await places();
        await page.locator(".cookies button").first().click();
        await expect(page.locator(".cookies")).toHaveCount(0);
        expect(await places()).toEqual(before);
        await page.evaluate(() =>
          localStorage.setItem("cookie-consent", "ask"),
        );
      }
    });

  for (const [width, height, before, after] of [
    [375, 812, "Tout afficher", "Cookies"],
    [1024, 768, "Compétences", "English"],
  ] as const)
    test(`the choice is reached and answered by keyboard at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await page.reload();
      await page.locator("#apropos").scrollIntoViewIfNeeded();
      await expect(page.locator(".cookies")).toBeVisible();
      const refuse = page.getByRole("button", { name: "Refuser" });
      const accept = page.getByRole("button", { name: "Accepter" });
      await page.getByText(before, { exact: true }).first().focus();
      for (const button of [refuse, accept]) {
        await page.keyboard.press("Tab");
        await expect(button).toBeFocused();
        // Visible, avec son contour, et pas sous la barre.
        await expect(button).toHaveCSS("outline-style", "solid");
        expect(
          await button.evaluate((el) => {
            const { left, top, width, height } = el.getBoundingClientRect();
            return el.contains(
              document.elementFromPoint(left + width / 2, top + height / 2),
            );
          }),
        ).toBe(true);
      }
      if (after === "English") {
        await page.keyboard.press("Tab");
        await expect(page.getByRole("link", { name: after })).toBeFocused();
        await page.keyboard.press("Shift+Tab");
      }
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Enter");
      await expect(page.locator(".cookies")).toHaveCount(0);
      // Rouvert dans le pied de page, entier à l'écran, puis le focus revient.
      const open = page.getByRole("button", { name: "Cookies" });
      await open.focus();
      await page.keyboard.press("Enter");
      await expect(refuse).toBeFocused();
      await expect(page.locator(".footer .cookies")).toBeInViewport({
        ratio: 1,
      });
      await page.keyboard.press("Enter");
      await expect(open).toBeFocused();
      expect(
        await page.evaluate(() => localStorage.getItem("cookie-consent")),
      ).toBe("denied");
    });
});

test("no form is left: nothing to send, no server function", async ({
  page,
}) => {
  for (const path of ["/", "/fr"]) {
    const html = await (await page.request.get(path)).text();
    expect(html).not.toMatch(
      /<form|<input|<textarea|api\/contact|script\.google/i,
    );
    expect(html).not.toMatch(/enregistrés chez Google|stored with Google/i);
  }
  expect((await page.request.get("/api/contact")).status()).toBe(404);
});

test("the development server stays on this computer", () => {
  const config = readFileSync("vite.config.ts", "utf8");
  expect(config.match(/\bhost:.*$/gm)).toEqual([
    'host: "localhost", port: 8080 },',
  ]);
  const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
  expect(scripts.dev).not.toContain("--host");
});

for (const [width, reducedMotion] of [
  [375, "reduce"],
  [768, "reduce"],
  [1440, "no-preference"],
] as const) {
  test(`WCAG AA audit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion });
    const audit = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        violations.map(({ id, nodes }) => [id, nodes.map((n) => n.html)]),
      ).toEqual([]);
    };
    await page.goto("/fr");
    await page.waitForTimeout(900);
    await audit();
    await page.goto("about:blank");
    await page.goto("/fr#levitation");
    await expect(title(page)).toHaveText("Levitation");
    await audit();
    if (width < 1024) {
      await page.goto("about:blank");
      await page.goto("/fr");
      await page.getByRole("button", { name: "Ouvrir le menu" }).click();
      await audit();
    }
    await page.goto("/rien");
    await audit();
  });
}
