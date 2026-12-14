import { expect, test, type Page } from "@playwright/test";
import { compteurDeQuestion, cran, partieContreUnBot, seConnecter } from "./parcours";

/**
 * La navigation à la manette, jouée avec une fausse manette.
 *
 * L'API des manettes se remplace : `navigator.getGamepads` est une fonction
 * comme une autre. On peut donc rejouer une pression sans matériel — et c'est
 * la seule façon de vérifier ce chemin en intégration continue, où aucune
 * manette n'est branchée.
 */
async function poserUneManette(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const pad = {
      index: 0,
      id: "Fausse manette de parcours",
      mapping: "standard",
      connected: true,
      timestamp: 0,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
    };
    (window as unknown as { __pad: typeof pad }).__pad = pad;
    navigator.getGamepads = () => [pad] as unknown as ReturnType<typeof navigator.getGamepads>;
  });
}

/** Une pression brève, comme sur une vraie manette : la boucle lit des fronts. */
async function presser(page: Page, bouton: number): Promise<void> {
  await page.evaluate((n) => {
    (window as unknown as { __pad: { buttons: { pressed: boolean }[] } }).__pad.buttons[n].pressed = true;
  }, bouton);
  await page.waitForTimeout(180);
  await page.evaluate((n) => {
    (window as unknown as { __pad: { buttons: { pressed: boolean }[] } }).__pad.buttons[n].pressed = false;
  }, bouton);
  await page.waitForTimeout(320);
}

const HAUT = 12;
const BAS = 13;
const GAUCHE = 14;
const DROITE = 15;
const A = 0;
const B = 1;
const Y = 3;
const LB = 4;
const RB = 5;
const START = 9;

/** Le curseur est-il dans la fenêtre ouverte, et non sur l'écran caché derrière ? */
function dansLaFenetre(page: Page): Promise<boolean> {
  return page.evaluate(() => !!document.activeElement?.closest('[aria-modal="true"]'));
}

test("un premier appui allume le mode manette et pose le curseur sur Jouer", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page);

  await presser(page, START);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  // Le curseur se pose sur le geste qu'on vient faire, pas sur le premier
  // bouton du document — qui est celui du volume.
  await expect(page.locator("html")).toHaveAttribute("data-gamepad", "on");
  await expect(page.locator('a[href="/jouer"]')).toBeFocused();

  // Et l'anneau doré est bien là : il dépendait d'une heuristique du
  // navigateur qui l'escamotait dès qu'on avait cliqué à la souris.
  const contour = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineWidth);
  expect(contour).toBe("4px");
});

test("la croix descend dans le menu et A ouvre l'écran choisi", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page);
  await presser(page, START);
  await page.keyboard.press("Escape");

  // Jouer d'abord : les modes ont quitté le menu principal pour cet écran.
  await presser(page, A);
  await page.waitForURL("/jouer", { timeout: 30_000 });
  await expect(page.locator('a[href="/multi"]')).toBeFocused();

  // Le Battle Royale s'est glissé entre les deux : il faut deux appuis, pas
  // un, pour atteindre l'Entraînement depuis le Multijoueur.
  await presser(page, BAS);
  await expect(page.locator('a[href="/royale"]')).toBeFocused();
  await presser(page, BAS);
  await expect(page.locator('a[href="/solo"]')).toBeFocused();
  await presser(page, A);
  // Le niveau compte : « Entraînement » nomme aussi une tuile du menu, et un
  // rôle sans niveau en trouverait plusieurs.
  await expect(page.getByRole("heading", { level: 1, name: "Entraînement" })).toBeVisible({ timeout: 30_000 });

  // À l'arrivée, le curseur entre par le contenu et non par la barre du haut.
  await expect(page.getByRole("navigation", { name: "Navigation du jeu" })).toBeVisible();
  const dansLaBarre = await page.evaluate(() =>
    !!document.querySelector('nav[aria-label="Navigation du jeu"]')?.contains(document.activeElement),
  );
  expect(dansLaBarre).toBe(false);
});

test("une partie se joue entièrement à la manette", async ({ page }) => {
  // Le chemin complet : le menu, le salon, une question et sa certitude. Chaque écran doit poser le curseur quelque part
  // d'utile — sans quoi la première pression sur A ne fait rien, et la manette
  // a l'air cassée.
  //
  // Joué sur le Multijoueur depuis que le Duel est sorti du menu. L'écart avec
  // l'ancien parcours : le Multi n'a pas de porte « contre le bot » qui lance
  // d'un geste, il faut asseoir des bots puis lancer depuis le salon — deux
  // écrans de plus à vérifier, et la place du curseur sur chacun.
  test.setTimeout(120_000);
  await poserUneManette(page);
  await seConnecter(page);

  // Start puis Échap, comme les deux parcours ci-dessus : la toute première
  // pression réveille le mode manette et pose le curseur, et une direction
  // employée pour ça déplace tantôt d'un cran, tantôt de zéro — selon que la
  // page a fini de s'installer. On réveille donc avec un geste qui ne dirige
  // rien, et la suite est déterministe.
  await presser(page, START);
  await page.keyboard.press("Escape");

  await expect(page.locator('a[href="/jouer"]')).toBeFocused();
  await presser(page, A);
  await page.waitForURL("/jouer", { timeout: 30_000 });

  // L'écran Jouer pose lui aussi son curseur, sur le premier mode.
  await expect(page.locator('a[href="/multi"]')).toBeFocused();
  await presser(page, A);
  // Multijoueur ouvre d'emblée un salon : la configuration s'y est fondue le
  // 30 octobre 2026.
  await page.waitForURL(/\/multi\/[0-9a-f-]{36}$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: /Salon/ })).toBeVisible({ timeout: 30_000 });

  // Seul, le départ est désactivé : le curseur se pose quand même dans le
  // salon, au lieu de rester sur la page d'avant ou de se perdre.
  await expect.poll(() => page.evaluate(() => document.activeElement !== document.body && document.activeElement !== null)).toBe(true);

  // Les bots s'asseyent à la souris : ce parcours vérifie où la manette pose
  // son curseur et ce que A déclenche, pas la conduite d'un réglage à crans —
  // que « les options du menu de pause » couvrent déjà.
  await cran(page, "Bots à la table", "3").click();
  await expect(page.getByText("4/8 joueurs")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Lancer la partie" }).focus();
  await presser(page, A);

  // En jeu : la première proposition, puis la certitude — le curseur passe de
  // l'une à l'autre tout seul, la réponse une fois donnée ne se rejoue pas.
  const proposition = page.getByTestId("proposition").first();
  await expect(proposition).toBeFocused({ timeout: 45_000 });
  await presser(page, A);
  await expect(page.getByTestId("certitude").first()).toBeFocused({ timeout: 20_000 });
  await presser(page, A);

  // La question a tourné : c'est la preuve que la manette a bien engagé.
  await expect(compteurDeQuestion(page)).toHaveAttribute("data-question", "2", { timeout: 45_000 });
});

/**
 * Une fenêtre ouverte garde le curseur, et B la referme.
 *
 * La croix cherchait sa cible dans tout le document : au bord du menu de
 * pause, elle passait sur les boutons de l'écran caché derrière le voile, et
 * A les activait sans qu'on les voie. B, lui, déclenchait le retour de
 * l'écran du dessous au lieu de refermer la fenêtre — on changeait d'écran en
 * voulant reprendre.
 */
test("la croix ne sort pas du menu de pause, et B le referme sur place", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page);
  await page.goto("/jouer");
  await expect(page.locator('a[href="/multi"]')).toBeVisible({ timeout: 30_000 });

  await presser(page, START);
  await expect(page.getByRole("dialog")).toBeVisible();
  for (const direction of [BAS, BAS, BAS, BAS, BAS, BAS, DROITE, DROITE, HAUT, HAUT, HAUT, HAUT, HAUT, HAUT, GAUCHE]) {
    await presser(page, direction);
    expect(await dansLaFenetre(page), "le curseur est sorti du menu de pause").toBe(true);
  }

  await presser(page, B);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(new URL(page.url()).pathname, "B a quitté l'écran au lieu de refermer le menu").toBe("/jouer");
});

/**
 * Les options du menu de pause s'ouvrent dans la fenêtre, et s'y règlent.
 *
 * Le lien « Options » quittait l'écran — donc la partie : on allait baisser la
 * musique et on en sortait. Depuis le 14 octobre 2026, elles prennent la place
 * du menu, et le volume général, qui y avait son curseur, n'est plus que dans
 * la barre système. Ce parcours garde ce que l'ancien vérifiait : un curseur
 * de la fenêtre se règle à la manette sans en sortir.
 */
test("les options du menu de pause s'ouvrent sur place, et se règlent à la manette", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page);
  const ecran = new URL(page.url()).pathname;
  await presser(page, START);
  const fenetre = page.getByRole("dialog");
  await expect(fenetre.getByRole("slider", { name: "Volume général" })).toHaveCount(0);
  await fenetre.getByRole("button", { name: "Options" }).click();
  await expect(fenetre.getByRole("button", { name: "‹ Retour" })).toBeVisible();
  expect(new URL(page.url()).pathname, "Options a quitté l'écran").toBe(ecran);

  const curseur = fenetre.getByRole("slider", { name: "Musique" });
  await curseur.focus();
  const avant = Number(await curseur.inputValue());
  await presser(page, A);
  await presser(page, DROITE);
  await presser(page, DROITE);
  await expect.poll(async () => Number(await curseur.inputValue()), { message: "la musique n'a pas bougé" }).toBeGreaterThan(avant);
  // Toujours dans la fenêtre : régler ne doit pas déplacer le curseur.
  expect(await dansLaFenetre(page)).toBe(true);

  // B sort du réglage, puis revient au menu — sans refermer la fenêtre.
  await presser(page, B);
  await presser(page, B);
  await expect(fenetre.getByRole("button", { name: "Reprendre" })).toBeVisible();
});

/**
 * Au salon : le tuto des points et la confirmation d'abandon.
 *
 * Le tuto s'ouvrait sans prendre le curseur — il restait sur le bouton qui
 * l'avait ouvert, sous le voile. Et B, là encore, déclenchait le retour : en
 * partie, c'est « Quitter la partie ? », qui s'ouvrait par-dessus le tuto.
 * Quant à cette confirmation, B la redemandait au lieu de l'annuler.
 */
test("au salon, B referme le tuto puis annule l'abandon", async ({ page }) => {
  test.setTimeout(90_000);
  await poserUneManette(page);
  await seConnecter(page, "Pia");
  await partieContreUnBot(page, { lancer: false });
  const salon = page.url();

  await page.getByRole("button", { name: /Découvrir le jeu/ }).focus();
  await presser(page, A);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect.poll(() => dansLaFenetre(page), { message: "le tuto n'a pas pris le curseur" }).toBe(true);

  await presser(page, B);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  await presser(page, B);
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect.poll(() => dansLaFenetre(page)).toBe(true);
  await presser(page, B);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  expect(page.url(), "B a quitté la partie au lieu d'annuler").toBe(salon);
});

/**
 * Une longue page se lit à la croix.
 *
 * La croix ne savait que sauter d'un bouton à l'autre : sur les Nouveautés
 * d'alors, passé les filtres du haut il n'y en avait plus, et soixante appuis
 * vers le bas laissaient le curseur sur le même filtre — trente mille pixels
 * de journal inatteignables à la manette. Les Nouveautés sont courtes depuis
 * le 14 décembre 2026 : les mentions légales, sans un bouton, tiennent le rôle.
 */
test("la croix fait défiler une longue page qui n'a plus de bouton plus bas", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page);
  await page.goto("/mentions-legales");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 30_000 });
  await presser(page, START);
  await page.keyboard.press("Escape");

  const defilement = () => page.evaluate(() => document.scrollingElement?.scrollTop ?? 0);
  for (let i = 0; i < 12; i++) await presser(page, BAS);
  await expect.poll(defilement, { message: "la page n'a pas défilé" }).toBeGreaterThan(800);

  const bas = await defilement();
  for (let i = 0; i < 2; i++) await presser(page, HAUT);
  await expect.poll(defilement, { message: "la page ne remonte pas" }).toBeLessThan(bas - 300);
  // Et pas d'un coup jusqu'en haut : on remonte en lisant.
  expect(await defilement()).toBeGreaterThan(0);
});

/**
 * L'atelier des figures prend trois gestes de plus que les autres fenêtres :
 * LB et RB changent de catégorie, Y tire au hasard — et Start y garde la
 * figure au lieu d'ouvrir le menu de pause par-dessus.
 */
test("l'atelier des figures se pilote à la manette : LB et RB, Y, Start qui garde, B qui annule", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page, "Manettière");
  await page.getByRole("button", { name: "Ta figure : ouvrir l'atelier" }).click();
  const atelier = page.getByRole("dialog", { name: "Ta figure" });
  await expect(atelier.getByRole("tab", { name: "Forme" })).toHaveAttribute("aria-selected", "true");

  await presser(page, RB);
  await expect(atelier.getByRole("tab", { name: "Yeux" })).toHaveAttribute("aria-selected", "true");
  // Le premier bouton pressé allume le mode manette, et l'atelier montre ses
  // touches : Start pour garder, et plus Échap.
  await expect(atelier.getByText("Start", { exact: true })).toBeVisible();
  await expect(atelier.getByText("Échap", { exact: true })).toBeHidden();
  await presser(page, LB);
  await presser(page, LB);
  await expect(atelier.getByRole("tab", { name: "Couleur" })).toHaveAttribute("aria-selected", "true");

  await presser(page, Y);
  await expect(atelier.getByText("Nouvelle figure tirée au hasard.")).toBeVisible();

  // Start garde, et referme — sans ouvrir la pause.
  await presser(page, START);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // B annule — sans rien changer, tout de suite.
  await page.getByRole("button", { name: "Ta figure : ouvrir l'atelier" }).click();
  await expect(atelier).toBeVisible();
  await presser(page, B);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Une figure changée : B demande confirmation, B y revient, et Start garde.
  await page.getByRole("button", { name: "Ta figure : ouvrir l'atelier" }).click();
  await expect(atelier).toBeVisible();
  await presser(page, Y);
  await presser(page, B);
  const confirmation = page.getByRole("alertdialog");
  await expect(confirmation).toBeVisible();
  await presser(page, B);
  await expect(confirmation).toHaveCount(0);
  await expect(atelier).toBeVisible();
  await presser(page, START);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("B ferme le menu des langues, et rien d'autre", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page);
  // Dans un salon, le retour de la barre demande confirmation : si B le
  // déclenchait aussi, « Quitter la partie ? » s'ouvrirait sous le menu.
  await partieContreUnBot(page, { lancer: false });
  const adresse = page.url();
  await presser(page, START);
  await page.keyboard.press("Escape");
  const bouton = page.getByRole("button", { name: /^(Langue|Language) : ?/ });
  await bouton.click();
  await expect(page.getByRole("menu")).toBeVisible();

  await presser(page, B);

  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  expect(page.url()).toBe(adresse);
  await expect(bouton).toBeFocused();
});
