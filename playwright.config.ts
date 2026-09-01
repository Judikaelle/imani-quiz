import { defineConfig, devices } from "@playwright/test";
import { E2E_ENV } from "./e2e/env";

/**
 * Les parcours de bout en bout.
 *
 * Les tests unitaires vérifient des décisions ; ceux-ci vérifient qu'on peut
 * encore jouer. C'est la seule chose qu'aucun test de fonction ne dira : un
 * bouton devenu invisible, un écran qui n'arrive plus, une manche qui ne
 * s'enchaîne pas laissent toute la suite au vert.
 *
 * Le serveur est monté en production plutôt qu'en développement : c'est ce que
 * les joueurs exécutent, et le mode développement remonte des avertissements
 * et rejoue les effets deux fois, ce qui fausse les temps.
 */
export default defineConfig({
  testDir: "./e2e",
  // Les parcours partagent une base : les faire tourner ensemble mélangerait
  // leurs duels, et le pool de questions de démonstration est petit.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  // Un duel complet de cinq questions tient largement dedans ; la marge sert
  // aux tours où le bot prend son temps.
  timeout: 150_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://127.0.0.1:3210",
    trace: "retain-on-failure",
    video: process.env.CI ? "retain-on-failure" : "off",
  },
  /**
   * Les deux moteurs, et pas seulement celui qui arrange.
   *
   * Le seul vrai défaut d'affichage du projet — une bande grise sur la colonne
   * du projecteur — n'existait que sous Firefox, et n'a été trouvé qu'en le
   * lançant. C'est aussi le moteur de Zen, donc celui sur lequel le jeu est
   * réellement joué ici. Les deux tournent l'un après l'autre : les parcours
   * partagent une base, et la faire jouer par deux navigateurs à la fois
   * mélangerait leurs duels.
   *
   * Le son se coupe différemment de part et d'autre — un argument de ligne de
   * commande d'un côté, une préférence de l'autre — et chaque parcours le
   * coupe une troisième fois côté application, parce qu'aucun des deux ne
   * suffit seul.
   */
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], launchOptions: { args: ["--mute-audio"] } },
    },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        // La valeur est une chaîne : `media.volume_scale` est une préférence
        // de type texte, et un nombre fait échouer le lancement du navigateur
        // sur un setIntPref.
        launchOptions: { firefoxUserPrefs: { "media.volume_scale": "0.0" } },
      },
    },
  ],
  webServer: {
    command: "npm run e2e:serveur",
    url: "http://127.0.0.1:3210",
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: { ...E2E_ENV, PORT: "3210" },
  },
});
