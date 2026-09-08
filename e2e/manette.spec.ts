import { expect, test, type Page } from "@playwright/test";
import { seConnecter } from "./parcours";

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

const BAS = 13;
const DROITE = 15;
const A = 0;
const START = 9;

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
  await expect(page.locator('a[href="/duel"]')).toBeFocused();

  await presser(page, BAS);
  await expect(page.locator('a[href="/duel/match"]')).toBeFocused();
  await presser(page, A);
  // Le niveau compte : « Playoffs » titre aussi les manches et la carte du
  // menu, et un rôle sans niveau en trouve quatre.
  await expect(page.getByRole("heading", { level: 1, name: "Playoffs" })).toBeVisible({ timeout: 30_000 });

  // À l'arrivée, le curseur entre par le contenu et non par la barre du haut.
  await expect(page.getByRole("navigation", { name: "Navigation du jeu" })).toBeVisible();
  const dansLaBarre = await page.evaluate(() =>
    !!document.querySelector('nav[aria-label="Navigation du jeu"]')?.contains(document.activeElement),
  );
  expect(dansLaBarre).toBe(false);
});

test("une partie se joue entièrement à la manette", async ({ page }) => {
  // Le chemin complet, celui qu'on n'avait jamais vérifié : le menu, l'écran
  // de duel, le salon, une question et sa certitude. Chaque écran doit poser
  // le curseur quelque part d'utile — sans quoi la première pression sur A
  // ne fait rien, et la manette a l'air cassée.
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
  await expect(page.locator('a[href="/duel"]')).toBeFocused();
  await presser(page, A);
  await page.waitForURL("/duel", { timeout: 30_000 });

  // L'écran de création pose le curseur sur le geste qu'on vient faire, et
  // non sur son premier réglage.
  await expect(page.getByRole("button", { name: "Créer un duel" })).toBeFocused();
  // À droite, et non en bas : les deux boutons sont côte à côte, et la
  // navigation à la manette suit la géométrie de l'écran, pas l'ordre du
  // document.
  await presser(page, DROITE);
  await expect(page.getByRole("button", { name: /Contre le bot/ })).toBeFocused();
  await presser(page, A);
  await expect(page.getByRole("heading", { name: "Salon" })).toBeVisible({ timeout: 30_000 });

  await expect(page.getByRole("button", { name: "Je suis en place" })).toBeFocused();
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
