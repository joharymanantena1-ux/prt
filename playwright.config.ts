import { defineConfig } from "@playwright/test";

/* Teste le site construit : lancer `npm run build` avant. PORT permet de
   choisir un autre port si 4173 est déjà pris par une autre copie. */
const port = process.env.PORT ?? "4173";
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests",
  timeout: 30000,
  expect: { timeout: 6000 },
  fullyParallel: true,
  workers: 4,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL, channel: "chrome", trace: "retain-on-failure" },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
