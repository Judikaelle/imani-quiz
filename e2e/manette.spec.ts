import { expect, test, type Page } from "@playwright/test";
import { aller, cran, duelContreLeBot, seConnecter } from "./parcours";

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
  // Le chemin complet : le menu, l'écran de configuration, le salon, une
  // question et sa certitude. Chaque écran doit poser le curseur quelque part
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
  await page.waitForURL("/multi", { timeout: 30_000 });

  // L'écran de configuration pose le curseur sur le geste qu'on vient faire,
  // et non sur son premier réglage. C'EST ICI QUE ÇA SE JOUE DEPUIS QUE L'AXE
  // « Format » ouvre l'écran : quatre cartes avant la porte, et `principal`
  // doit rester ce qui porte `data-gamepad-default`.
  await expect(page.getByRole("button", { name: /Lancer la partie/ })).toBeFocused();

  // Les bots s'asseyent à la souris : ce parcours vérifie où la manette pose
  // son curseur et ce que A déclenche, pas la conduite d'un réglage à crans —
  // que « le volume du menu de pause » couvre déjà.
  await cran(page, "Bots à la table", "3").click();
  await page.getByRole("button", { name: "Lancer la partie" }).focus();
  await presser(page, A);
  await expect(page.getByRole("heading", { name: "Salon" })).toBeVisible({ timeout: 30_000 });

  // Le salon pose le curseur sur le départ, et non sur « Ajouter un bot ».
  await expect(page.getByRole("button", { name: "Lancer la partie" })).toBeFocused();
  await presser(page, A);

  // En jeu : la première proposition, puis la certitude — le curseur passe de
  // l'une à l'autre tout seul, la réponse une fois donnée ne se rejoue pas.
  const proposition = page.getByTestId("proposition").first();
  await expect(proposition).toBeFocused({ timeout: 45_000 });
  await presser(page, A);
  await expect(page.getByTestId("certitude").first()).toBeFocused({ timeout: 20_000 });
  await presser(page, A);

  // La question a tourné : c'est la preuve que la manette a bien engagé.
  await expect(page.getByText(/Question 2\/\d+/)).toBeVisible({ timeout: 45_000 });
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

test("le volume du menu de pause se règle à la manette", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page);
  await presser(page, START);
  const curseur = page.getByRole("dialog").getByRole("slider", { name: "Volume général" });
  await curseur.focus();
  const avant = Number(await curseur.inputValue());

  await presser(page, A);
  await presser(page, DROITE);
  await presser(page, DROITE);
  await expect.poll(async () => Number(await curseur.inputValue()), { message: "le volume n'a pas bougé" }).toBeGreaterThan(avant);
  // Toujours dans la fenêtre : régler ne doit pas déplacer le curseur.
  expect(await dansLaFenetre(page)).toBe(true);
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
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);
  const salon = page.url();

  await page.getByRole("button", { name: /Comment on marque des points/ }).focus();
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
 * Au projecteur, A déroule la carte temps par temps, comme l'espace.
 *
 * Le curseur s'y pose d'office sur « Question suivante », la cible d'entrée
 * de l'écran : A cliquait donc ce bouton, qui coupe tout ce qui reste à voir.
 * L'hôte sautait chaque carte d'un seul appui — et perdait précisément ce que
 * le projecteur raconte — pendant que l'invité, qui n'a pas ce bouton, la
 * déroulait normalement.
 */
test("au projecteur, A déroule la carte au lieu de la sauter", async ({ page }) => {
  test.setTimeout(120_000);
  await poserUneManette(page);
  await seConnecter(page, "Pierre", "pierre");
  await aller(page, "/debug?onglet=eprouver");
  await page.getByRole("button", { name: "Ouvrir le reveal" }).click();
  await page.waitForURL(/\/duel\/[0-9a-f-]+$/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Lancer le reveal" }).click();

  const scene = page.locator("[data-reveal]");
  const compteur = page.getByTestId("compteur-cartes");
  await expect(compteur).toHaveText("1/3", { timeout: 30_000 });

  await presser(page, START);
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).toHaveAttribute("data-gamepad", "on");

  await presser(page, A);
  await page.waitForTimeout(1500);
  await expect(compteur, "A a sauté la carte entière").toHaveText("1/3");

  // Et A déroule vraiment : quelques appuis mènent la carte à son terme. Le
  // passage à la carte suivante, une fois au bout, suit le même geste que
  // l'espace — voir duel.spec.ts.
  for (let n = 0; n < 12 && (await scene.getAttribute("data-reveal")) !== "fini"; n++) {
    await presser(page, A);
    await page.waitForTimeout(900);
  }
  await expect(scene).toHaveAttribute("data-reveal", "fini");
});

/**
 * Une longue page se lit à la croix.
 *
 * La croix ne savait que sauter d'un bouton à l'autre : sur les Nouveautés,
 * passé les filtres du haut il n'y en a plus, et soixante appuis vers le bas
 * laissaient le curseur sur le même filtre — trente mille pixels de journal
 * inatteignables à la manette.
 */
test("la croix fait défiler une longue page qui n'a plus de bouton plus bas", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page);
  await page.goto("/nouveautes");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 30_000 });
  await presser(page, START);
  await page.keyboard.press("Escape");

  const defilement = () => page.evaluate(() => document.scrollingElement?.scrollTop ?? 0);
  for (let i = 0; i < 12; i++) await presser(page, BAS);
  await expect.poll(defilement, { message: "la page n'a pas défilé" }).toBeGreaterThan(1500);

  const bas = await defilement();
  for (let i = 0; i < 4; i++) await presser(page, HAUT);
  await expect.poll(defilement, { message: "la page ne remonte pas" }).toBeLessThan(bas - 500);
  // Et pas d'un coup jusqu'en haut : on remonte en lisant.
  expect(await defilement()).toBeGreaterThan(0);
});
