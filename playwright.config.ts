import { defineConfig, devices } from "@playwright/test";
import { E2E_ENV } from "./e2e/env";

/**
 * La porte : `npm run e2e:porte`, que lance le hook d'avant poussée.
 *
 * Ce qui change sous elle, et seulement sous elle — pendant qu'on travaille,
 * garder un serveur levé, viser un fichier ou glisser un `.only` restent
 * permis :
 *
 * - **un serveur déjà levé sur le port est refusé** au lieu d'être réutilisé.
 *   Le hook jouait sinon ses parcours contre le code de quelqu'un d'autre :
 *   celui d'un agent qui travaille dans son propre arbre, ou la construction
 *   d'hier restée ouverte — et validait la poussée sur ce code-là ;
 * - **la construction est celle du hook**, faite à l'étape d'avant : le
 *   serveur des parcours en refaisait une seconde (voir `e2e:serveur`). Aucune
 *   page n'est précalculée à partir d'une base, donc construire avec ou sans
 *   l'environnement des parcours rend le même résultat ;
 * - **un `.only` oublié échoue**, au lieu de réduire la porte à un parcours
 *   affiché en vert ;
 * - **dix échecs arrêtent tout** : une régression large — un libellé de
 *   connexion changé — faisait attendre chaque parcours jusqu'à sa limite, et
 *   bloquait la poussée des heures pour une erreur visible dès la première
 *   minute.
 */
const PORTE = !!process.env.PORTE;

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
   * Ni duel ni Banc d'essai, depuis le 4 octobre 2026.
   *
   * Le duel, sorti de la porte quand il pesait 42 % du travail d'une
   * poussée, est retiré avec ses parcours : on joue à deux dans le
   * Multijoueur, que multijoueur.spec.ts et playoffs-multi.spec.ts couvrent.
   * Ceux qui passaient par un duel pour vérifier autre chose — le clavier, la
   * manette, Mes erreurs, les Statistiques, la coupure réseau — jouent
   * désormais une partie contre un bot (partieContreUnBot).
   *
   * Le Banc d'essai, qui n'était plus vérifié, est retiré à son tour le
   * 27 novembre 2026, avec l'onglet « Régler » du debug.
   */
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
   * « Aucun parcours ne rejoint une partie sans code » n'était plus vrai : le
   * premier du Multijoueur le faisait, et pouvait atterrir dans le salon que
   * l'autre moteur ouvrait au même moment sous le même hôte. Il rejoint
   * maintenant avec le code ; le chemin sans code se vérifie contre une vraie
   * base, dans lib/multi/salle-jeu.test.ts.
   *
   * `fullyParallel` reste faux : le parallélisme est au fichier, et les
   * parcours d'un même fichier gardent leur ordre — plusieurs racontent une
   * suite, jouer puis relire ce qu'on a joué.
   */
  workers: 3,
  fullyParallel: false,
  /**
   * Avant tout parcours, le serveur doit venir de CETTE copie de travail.
   *
   * Le port est celui de toutes les copies de la machine, et un serveur
   * réutilisé (voir `reuseExistingServer`) pouvait être celui d'un autre
   * worktree : les parcours jouaient son code, puis perdaient la connexion
   * quand il s'arrêtait (1er novembre 2026). Voir lib/depot/serveur-des-parcours.ts.
   */
  globalSetup: "./e2e/garde-du-serveur.ts",
  forbidOnly: PORTE,
  maxFailures: PORTE ? 10 : 0,
  /**
   * Une reprise, comme l'intégration continue en accordait.
   *
   * Les plus longs de ces parcours courent contre de vraies horloges : une
   * partie complète, deux navigateurs, un projecteur qui s'écoule au rythme réel. Trois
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
  // Une partie complète de cinq questions tient largement dedans ; la marge
  // sert aux tours où le bot prend son temps.
  timeout: 150_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://127.0.0.1:3210",
    // Les parcours lisent le jeu en français : sans cela, la langue du
    // navigateur de la machine déciderait de ce qu'ils voient.
    locale: "fr-FR",
    /*
     * La chronologie d'un échec, pas son film.
     *
     * `retain-on-failure` ENREGISTRE pour chaque exécution et ne jette
     * qu'après coup : le screencast est donc payé sur chaque parcours
     * vert. Les instantanés du DOM et le journal des actions restent — c'est
     * ce dont les enquêtes de ce dépôt se sont servies, jamais des images.
     */
    trace: { mode: "retain-on-failure", screenshots: false },
    // La trace suffit à comprendre un échec, et elle est déjà gardée : une
    // vidéo par parcours raté coûterait des dizaines de mégaoctets sur le
    // poste, là où la CI les jetait après coup.
    video: "off",
    /*
     * Une action sur un élément absent attendait la limite du test — deux
     * minutes et demie, davantage pour les parcours qui la relèvent. Les
     * attentes longues voulues ont leur propre délai (`toBeVisible({ timeout
     * })`, `expect.poll`) : ce plafond ne vise que l'action qui ne trouve rien.
     */
    actionTimeout: 30_000,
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
    //
    // Et la base repart de zéro d'abord (voir lib/depot/vider-e2e.ts) : elle
    // cumulait les parties de chaque poussée, et trois parcours passaient sur
    // cet historique plutôt que sur ce qu'ils venaient de jouer.
    command: "npm run e2e:vider && npm run e2e:migrer && npm run e2e:serveur",
    url: "http://127.0.0.1:3210",
    // On réutilise un serveur déjà debout pendant qu'on travaille : en relancer
    // un à chaque essai coûterait une construction complète. Jamais sous la
    // porte — voir PORTE en tête de fichier. Et seulement s'il vient de cette
    // copie de travail : `globalSetup` le lui demande, et refuse les autres.
    reuseExistingServer: !PORTE,
    timeout: 180_000,
    // Le tunnel d'arrivée ne compte que sur le site des joueurs ; ce serveur
    // est en local, et e2e/arrivee.spec.ts doit voir ses étapes s'écrire
    // (lib/arrivee/arrivee.ts, `compteLesArrivees`).
    env: { ...E2E_ENV, PORT: "3210", TQ_ARRIVEES_LOCALES: "1" },
  },
});
