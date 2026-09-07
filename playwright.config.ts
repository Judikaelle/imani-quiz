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
  /**
   * Six travailleurs, et non un.
   *
   * La crainte — les parcours partagent une base, donc ils mélangeraient
   * leurs duels — ne résiste pas à l'examen : aucun parcours ne rejoint une
   * partie sans code, un compte de démonstration tire ses questions d'un
   * mélange en mémoire sans rien lire en base, la fenêtre de non-répétition
   * retombe sur le pool entier plutôt que d'échouer, et les assertions
   * portent sur des marqueurs uniques ou sur la présence d'un élément,
   * jamais sur un compteur global. Le serveur, lui, ne tient qu'une
   * connexion : plusieurs travailleurs ne lui font que des requêtes
   * concurrentes, ce que deux joueurs font déjà.
   *
   * Mesuré sur la suite entière : 13 min 18 s à un travailleur, 5 min 25 s à
   * trois, 4 min 14 s à six. Six a pourtant été écarté : la suite y est
   * passée deux fois, puis a rendu deux échecs non reproductibles sur un lot
   * relancé aussitôt. Rien n'indiquait une interférence entre parcours — le
   * serveur Next est unique et six joueurs simultanés l'occupent pendant que
   * les parcours, eux, courent contre de vrais chronos. Un garde-fou
   * capricieux ne garde rien : au troisième blocage injustifié on le
   * contourne. La minute et demie rendue achète cette marge.
   *
   * En intégration continue, un seul : le runner d'un dépôt privé a deux
   * cœurs, et les parcours à la manette dépendent du rythme de
   * `requestAnimationFrame` — affamés, ils ratent leurs échéances et rendent
   * un rouge qui ne parle que de la machine. Personne n'attend la CI, elle
   * peut prendre son temps ; c'est l'exécution locale, avant de pousser, qui
   * devait descendre.
   *
   * `fullyParallel` reste faux : le parallélisme est au fichier, et les
   * parcours d'un même fichier gardent leur ordre — plusieurs racontent une
   * suite, jouer puis relire ce qu'on a joué.
   */
  workers: process.env.CI ? 1 : 3,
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
   * réellement joué ici. Les deux se partagent les travailleurs, sans ordre
   * imposé.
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
