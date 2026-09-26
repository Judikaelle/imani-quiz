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
  /*
   * LE DUEL N'EST PLUS DANS LA PORTE.
   *
   * Il pesait 42 % des quarante-sept minutes de travail d'une poussée — à lui
   * seul plus que tout le reste réuni — pour un mode qui sort du menu : on
   * joue désormais à deux dans le Multijoueur, et le duel ne reste joignable
   * que par un lien direct.
   *
   * Ignorés, pas supprimés : ces parcours savent des choses qu'aucun autre ne
   * sait, et le jour où le duel revient ou qu'on veut vérifier ce qu'il est
   * devenu, `npm run e2e:duel` les rejoue tels quels. Un fichier effacé, lui,
   * ne se rejoue pas.
   *
   * Ce qui les remplace dans la porte : multijoueur.spec.ts et
   * playoffs-multi.spec.ts, qui couvrent le même terrain à deux joueurs et
   * au-delà.
   */
  testIgnore: ["duel.spec.ts", "deux-joueurs.spec.ts", "playoffs.spec.ts"],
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
   * L'intégration continue a disparu, et le hook d'avant poussée a pris sa
   * place : ces trois travailleurs tournent donc sur un poste de travail, qui
   * fait autre chose en même temps. C'est ce qui justifie la reprise
   * ci-dessous.
   *
   * `fullyParallel` reste faux : le parallélisme est au fichier, et les
   * parcours d'un même fichier gardent leur ordre — plusieurs racontent une
   * suite, jouer puis relire ce qu'on a joué.
   */
  workers: 3,
  fullyParallel: false,
  forbidOnly: false,
  /**
   * Une reprise, comme l'intégration continue en accordait.
   *
   * Les plus longs de ces parcours courent contre de vraies horloges : un duel
   * complet, deux navigateurs, un projecteur qui s'écoule au rythme réel. Trois
   * travailleurs sur un poste qui fait autre chose en même temps, et l'un
   * d'eux rate son échéance — deux fois de suite le 2026-09-15, sur un
   * parcours différent à chaque fois, et chacun vert joué seul.
   *
   * La CI accordait cette reprise pour exactement cette raison, sur un runner
   * à deux cœurs. Le hook a pris sa place de porte ; il reprend sa politique.
   * Une reprise ne cache rien : Playwright annonce « flaky » et le dit dans le
   * compte final, là où zéro reprise refusait la poussée pour la charge de la
   * machine.
   */
  retries: 1,
  reporter: [["list"]],
  // Un duel complet de cinq questions tient largement dedans ; la marge sert
  // aux tours où le bot prend son temps.
  timeout: 150_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://127.0.0.1:3210",
    /*
     * La chronologie d'un échec, pas son film.
     *
     * `retain-on-failure` ENREGISTRE pour les cent soixante-deux exécutions et
     * ne jette qu'après coup : le screencast est donc payé sur chaque parcours
     * vert. Les instantanés du DOM et le journal des actions restent — c'est
     * ce dont les enquêtes de ce dépôt se sont servies, jamais des images.
     */
    trace: { mode: "retain-on-failure", screenshots: false },
    // La trace suffit à comprendre un échec, et elle est déjà gardée : une
    // vidéo par parcours raté coûterait des dizaines de mégaoctets sur le
    // poste, là où la CI les jetait après coup.
    video: "off",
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
    // La migration part avec le serveur, et avec le même environnement : c'est
    // le seul endroit qui connaisse les chemins des bases jetables. Sans elle,
    // un schéma qui vient de changer donnait un serveur tout neuf devant une
    // base d'hier — et chaque parcours attendait son écran deux minutes et
    // demie avant de renoncer, sans que rien ne dise pourquoi.
    command: "npm run e2e:migrer && npm run e2e:serveur",
    url: "http://127.0.0.1:3210",
    // On réutilise un serveur déjà debout : pendant qu'on travaille, en
    // relancer un à chaque essai coûterait une construction complète.
    reuseExistingServer: true,
    timeout: 180_000,
    env: { ...E2E_ENV, PORT: "3210" },
  },
});
