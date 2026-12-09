import { expect, type Locator, type Page } from "@playwright/test";
import { E2E_MOT_DE_PASSE } from "./env";

/**
 * Les gestes qu'un parcours refait à chaque fois.
 *
 * Écrits en termes de ce qu'on voit — un rôle, un libellé — ou de points
 * d'accroche explicites. Jamais en sélecteurs de classes : un test qui connaît
 * les classes casse à la moindre retouche de style, ce qui apprend à ne plus
 * toucher au style.
 */
/**
 * Ouvrir une page SANS attendre `load`, là où `load` ne tombe pas.
 *
 * Playwright l'attend par défaut. Sous Firefox, sur certaines pages de ce jeu,
 * `load` reste ouvert bien après que tout est arrivé : mesuré à 17 811 ms
 * quand `domContentLoaded` tombait à 41 et que la dernière ressource finissait
 * à 436. Rien n'était en vol — ni requête, ni média, ni image, ni police. La
 * page était affichée et cliquable ; c'est le compteur de Gecko qui ne se
 * fermait pas.
 *
 * Ce qui le retenait est identifié depuis le 27 octobre 2026 : la piste de
 * musique de la page QUITTÉE. MenuMusic pose la source de son `<audio>` dès
 * que /api/musique répond, c'est-à-dire à l'arrivée sur l'écran — l'instant
 * même où un parcours enchaîne son `goto`. Posée dans les quelques
 * millisecondes qui suivent le départ de la navigation, cette source entre
 * dans le groupe de chargement de l'onglet, que la page suivante hérite, et
 * Firefox ne l'annule jamais : le `load` attend jusqu'à ce qu'elle échoue,
 * 16 secondes plus tard, ou jusqu'à la fermeture du contexte. Le journal de
 * Firefox le montre en clair (`MOZ_LOG=LoadGroup:5` dans l'environnement du
 * navigateur) ; Chromium n'a pas le défaut. Depuis, une musique coupée ne
 * se télécharge plus, et les parcours la coupent — e2e/musique.spec.ts y
 * veille.
 *
 * Sous trois travailleurs ce retard dépasse les 150 secondes : le parcours du
 * mode debug coûtait cinq minutes en Firefox pour trois secondes et demie en
 * Chromium, et le parcours solo mourait sur `/solo` depuis des jours.
 *
 * RÉSERVÉ AUX PAGES OÙ LE BLOCAGE A ÉTÉ MESURÉ — `/debug`, `/solo` et la
 * séance `/solo/<id>` —, où l'adresse s'attend alors par `attendreAdresse`.
 * Passer toute la suite dessus a été essayé et retiré : `load` servait aussi de
 * barrière d'hydratation, et sans elle un parcours du Multijoueur cliquait des
 * boutons auxquels React n'était pas encore attaché. Attendre React à la place
 * n'a pas suffi. Tant que cette course n'est pas comprise, on ne raccourcit
 * que là où l'on sait ce qu'on gagne.
 */
export async function aller(page: Page, url: string): Promise<void> {
  await page.goto(url, { waitUntil: "domcontentloaded" });
}

/**
 * Attendre une adresse, sur une page ouverte par `aller`.
 *
 * `waitForURL` attend `load`, lui aussi, et même quand l'adresse change sans
 * quitter le document — un `redirect()` d'action serveur, un lien de Next :
 * Playwright attend alors le `load` du document EN COURS. Ouvert par `aller`,
 * ce document peut ne pas l'avoir encore émis, et l'attente porte sur le
 * blocage même qu'`aller` contournait.
 *
 * C'est ce qui a fait refuser les poussées du 18 et du 19 octobre 2026 :
 * « Commencer » menait bien à la séance, et `waitForURL` expirait au bout de
 * 60 secondes sur `/solo` ; ou bien il passait, et c'était l'ouverture de la
 * séance par un second compte qui attendait son `load` jusqu'aux 150 secondes
 * du parcours. Une fois sur neuf environ, en Firefox seulement.
 */
export async function attendreAdresse(page: Page, url: string | RegExp, timeout: number): Promise<void> {
  await page.waitForURL(url, { timeout, waitUntil: "domcontentloaded" });
}

/** `identifiant` : un compte du roster, « demo » et son mot de passe partagé, ou « invite » — jouer sans compte. */
export async function seConnecter(page: Page, prenom = "Testeuse", identifiant = "demo"): Promise<void> {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("duel-master-volume", "0");
      localStorage.setItem("duel-music-volume-full", "0");
      localStorage.setItem("duel-fx", "off");
      // Le tuto des points s'ouvre seul à la première visite d'un salon
      // (lib/tuto/parcours.ts) : chaque parcours serait un nouveau joueur, et
      // la fenêtre couvrirait le salon. Celui qui l'éprouve retire la clé.
      localStorage.setItem("duel-tuto-points-vu", "1");
    } catch {
      /* stockage refusé : les parcours s'en passent */
    }
    /*
     * Aucune manette, sauf celle qu'un parcours fabrique lui-même.
     *
     * Le navigateur voit les manettes RÉELLEMENT branchées sur la machine, et
     * il y en a deux ici. Un stick qui dérive ou un bouton enfoncé émet alors
     * `duel:back` en pleine partie, la barre système ouvre « Quitter la
     * partie ? », et la fenêtre couvre l'écran : le parcours clique dans le
     * vide jusqu'à expiration. C'est ce qui a fait refuser une poussée le
     * 2026-09-15, sur le BO3 des Playoffs — le plus long des parcours, donc
     * le plus exposé — et seulement en Firefox, qui n'attend pas un geste de
     * l'utilisateur pour exposer les manettes.
     *
     * Même raison que le son coupé juste au-dessus : ce qui est branché sur
     * la machine ne doit pas décider si une poussée passe.
     *
     * `__pad` est posé par e2e/manette.spec.ts, dont le script d'init tourne
     * avant celui-ci : le parcours de la manette garde la sienne.
     */
    if (!("__pad" in window)) {
      Object.defineProperty(navigator, "getGamepads", { value: () => [], configurable: true });
    }
  });
  await page.goto("/login");
  if (identifiant === "invite") {
    // Jouer sans compte : un pseudo seul, sans identifiant ni mot de passe.
    await page.getByLabel("Ton pseudo", { exact: true }).fill(prenom);
    await page.getByRole("button", { name: /Jouer/ }).click();
  } else {
    await seConnecterAvecUnCompte(page, prenom, identifiant);
  }
  // On attend le menu, pas le titre : « Imani Quiz » s'affiche aussi sur
  // l'écran de connexion, si bien qu'une attente sur lui passait avant même
  // que le cookie ne soit posé — tous les parcours se jouaient alors sur la
  // page de connexion, et leurs assertions négatives y passaient au vert.
  await page.waitForURL("/", { timeout: 30_000 });
  await expect(page.getByRole("link", { name: /Jouer/ }).first()).toBeVisible({ timeout: 30_000 });
}

async function seConnecterAvecUnCompte(page: Page, prenom: string, identifiant: string): Promise<void> {
  await page.getByPlaceholder("Identifiant").fill(identifiant);
  await page.getByPlaceholder("Mot de passe").fill(E2E_MOT_DE_PASSE);
  // Ce champ n'apparaît que pour le compte de démonstration.
  // Ce champ n'existe que pour le compte de démonstration : ailleurs, le
  // prénom vient du compte.
  if (identifiant.startsWith("demo")) await page.getByPlaceholder(/Ton pseudo/).fill(prenom);
  await page.getByRole("button", { name: "Se connecter" }).click();
}

/**
 * Choisit une valeur dans un réglage à crans.
 *
 * Les réglages montraient deux flèches et la seule valeur retenue ; ils
 * montrent maintenant tous leurs crans. On désigne donc la valeur voulue au
 * lieu de compter les pas depuis celle de départ — ce qui ne dépend plus de
 * ce que le réglage affichait en arrivant.
 *
 * Visé dans SON groupe : « 5 » existe aussi bien en questions qu'ailleurs, et
 * `exact` évite d'attraper « 15 ».
 */
export function cran(page: Page, reglage: string, valeur: string) {
  return page.getByRole("radiogroup", { name: reglage }).getByRole("radio", { name: valeur, exact: true });
}

/**
 * Rejoindre au code, depuis Jouer.
 *
 * Le champ vivait derrière « J'ai un code », sur chaque écran de
 * configuration ; ils se sont fondus dans le salon le 30 octobre 2026, et la
 * carte « Rejoindre » de Jouer prend tous les codes, quel que soit le mode.
 */
export async function rejoindreAuCode(page: Page, code: string) {
  await page.goto("/jouer");
  await page.getByLabel("Code de la table").fill(code);
  await page.getByRole("button", { name: "Rejoindre" }).click();
}

/**
 * Ouvrir un salon : /multi, /multi/match ou /royale l'ouvrent d'emblée depuis
 * le 30 octobre 2026, et ses réglages sont des tuiles qu'on règle sur place.
 */
export async function ouvrirUnSalon(page: Page, adresse: "/multi" | "/multi/match" | "/royale" = "/multi"): Promise<void> {
  await page.goto(adresse);
  await expect(page.getByRole("heading", { name: /Salon/ })).toBeVisible({ timeout: 30_000 });
}

/**
 * Une partie de Multijoueur contre un bot, au salon — ou lancée.
 *
 * Le plus court chemin vers une vraie question, depuis le retrait du duel
 * (4 octobre 2026) : c'était `duelContreLeBot`, puis « Je suis en place ».
 * Le plus petit format et le chrono le plus court : un parcours n'a rien à
 * gagner à jouer dix questions là où cinq prouvent la même chose, ni à
 * attendre un bot qui tire son heure de réponse dans un chrono de quinze
 * secondes.
 */
export async function partieContreUnBot(page: Page, options: { lancer?: boolean } = {}): Promise<void> {
  await ouvrirUnSalon(page);
  await cran(page, "Questions", "5").click();
  await cran(page, "Temps par question", "10 s").click();
  await cran(page, "Bots à la table", "1").click();
  // Le bot assis, les réglages d'avant le sont aussi : les actions d'un même
  // navigateur partent l'une après l'autre.
  await expect(page.getByText("2/8 joueurs")).toBeVisible({ timeout: 20_000 });
  if (options.lancer === false) return;
  await page.getByRole("button", { name: "Lancer la partie" }).click();
}

/** Le projecteur, qui s'allume de lui-même : la fin d'une partie, et donc la fin d'une boucle. */
export const finDePartie = (page: Page) => page.locator("[data-reveal-multi]");

/**
 * La question a-t-elle tourné depuis la mise ?
 *
 * Oui si le projecteur est là, ou si le compteur a changé — ou disparu :
 * après la dernière question, un écran de chargement le remplace le temps que
 * les résultats arrivent, avant le projecteur.
 *
 * Le compteur se lit SANS ATTENDRE, et c'est tout le point. `textContent`
 * attend sans fin un élément absent — la configuration ne fixe aucun
 * `actionTimeout` —, si bien qu'un tour de sondage tombé sur ce chargement
 * restait suspendu jusqu'à l'échéance : le parcours concluait « la question
 * n'a pas tourné » d'une partie finie. Une borne de temps aurait fait pire dans
 * l'autre sens, en prenant un compteur lent à lire pour un compteur disparu ;
 * `allTextContents` rend ce qui est là, ou rien, tout de suite.
 */
/**
 * Le compteur de la question en cours. On lit son attribut `data-question`, pas
 * son texte : la 0.77.0 a retiré le mot « Question » de l'écran, et les
 * parcours, qui cherchaient « Question n/5 », ont cru que plus aucune partie
 * n'avançait — dix échecs d'un coup, sur un jeu qui marchait. Le texte est
 * fait pour l'œil ; l'attribut, pour nous.
 */
export function compteurDeQuestion(page: Page): Locator {
  return page.locator("[data-question]");
}

/** Le numéro de la question en cours, tel que le compteur le porte — null s'il n'est pas là. */
async function numeroDeQuestion(compteur: Locator): Promise<string | null> {
  return (await compteur.count()) > 0 ? compteur.first().getAttribute("data-question") : null;
}

async function aTourne(fin: Locator, compteur: Locator, avant: string | null): Promise<boolean> {
  if (await fin.isVisible()) return true;
  return (await numeroDeQuestion(compteur)) !== avant;
}

/**
 * Répond à la question en cours : une proposition, puis la certitude qui
 * l'engage — et attend que la question ait tourné avant de rendre la main.
 *
 * Cette dernière attente n'est pas un confort. Sans elle, le tour suivant
 * retombait sur la question déjà engagée : ses propositions se rouvraient un
 * instant, on en cliquait une, et la certitude restait désactivée pour de bon
 * puisque la mise était faite. L'échec se lisait alors sur un bouton qui
 * n'avait rien fait de mal.
 */
export async function repondre(page: Page): Promise<void> {
  const compteur = compteurDeQuestion(page);
  // Attendu, comme l'était le texte : lu pendant le décompte, avant que le
  // compteur n'existe, « rien » deviendrait « 1 » et passerait pour un tour.
  const avant = await compteur.first().getAttribute("data-question").catch(() => null);

  const proposition = page.getByTestId("proposition").first();
  await expect(proposition).toBeEnabled({ timeout: 30_000 });
  await proposition.click();

  const certitude = page.getByTestId("certitude").first();
  await expect(certitude).toBeEnabled({ timeout: 20_000 });
  await certitude.click();

  const fin = finDePartie(page);
  await expect
    .poll(
      () => aTourne(fin, compteur, avant),
      { timeout: 45_000, message: "la question n'a pas tourné après la mise" },
    )
    .toBe(true);
}

/**
 * Répond faux, en s'avançant — pour fabriquer une erreur à coup sûr.
 *
 * Le corpus des parcours répond « A » à toute question et préfixe ses
 * propositions par leur lettre (voir scripts/semer-e2e.ts) : celle qui
 * commence par « B » rate à tous les coups, y compris sur la question longue,
 * dont les propositions sont des phrases entières. Sans cette certitude, le
 * parcours dépendrait du tirage — et c'est arrivé : il a échoué en
 * intégration continue le jour où la question longue est sortie.
 *
 * La certitude annoncée est haute, parce que c'est ce que l'écran distingue :
 * une erreur assénée n'est pas une erreur au hasard.
 */
export async function repondreFaux(page: Page): Promise<void> {
  const compteur = compteurDeQuestion(page);
  // Attendu, comme l'était le texte : lu pendant le décompte, avant que le
  // compteur n'existe, « rien » deviendrait « 1 » et passerait pour un tour.
  const avant = await compteur.first().getAttribute("data-question").catch(() => null);

  const fausse = page.getByTestId("proposition").filter({ hasText: /^B[)\s]/ }).or(page.getByTestId("proposition").filter({ hasText: /^B$/ })).first();
  await expect(fausse).toBeEnabled({ timeout: 30_000 });
  await fausse.click();

  const assuree = page.getByTestId("certitude").filter({ hasText: /J'y crois/ });
  await expect(assuree).toBeEnabled({ timeout: 20_000 });
  await assuree.click();

  const fin = finDePartie(page);
  await expect
    .poll(
      () => aTourne(fin, compteur, avant),
      { timeout: 45_000, message: "la question n'a pas tourné après la mise" },
    )
    .toBe(true);
}

/**
 * Répond sans attendre que la question tourne.
 *
 * Il faut ça pour jouer à deux : la question ne tourne que quand les deux
 * joueurs ont engagé leur réponse, donc attendre après le premier bloquerait
 * avant même que le second ait joué.
 */
export async function repondreSansAttendre(page: Page): Promise<void> {
  const proposition = page.getByTestId("proposition").first();
  await expect(proposition).toBeEnabled({ timeout: 40_000 });
  await proposition.click();
  const certitude = page.getByTestId("certitude").first();
  await expect(certitude).toBeEnabled({ timeout: 20_000 });
  await certitude.click();
}

/** Joue toutes les questions jusqu'à ce que le projecteur s'allume. */
export async function jouerJusquAuProjecteur(page: Page, questions = 5): Promise<void> {
  const fin = finDePartie(page);
  const proposition = page.getByTestId("proposition").first();
  // Une marge sur le nombre de tours : une question close par le chrono ne
  // demande pas de réponse, et le parcours ne doit pas s'arrêter pour ça.
  for (let i = 0; i < questions + 3; i++) {
    // Le premier des deux : une question à répondre, ou la fin de la partie.
    await expect(proposition.or(fin).first()).toBeVisible({ timeout: 45_000 });
    if (await fin.isVisible()) return;
    await repondre(page);
  }
  await expect(fin).toBeVisible({ timeout: 45_000 });
}
