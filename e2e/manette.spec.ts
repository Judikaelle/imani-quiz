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
const A = 0;
const START = 9;

test("un premier appui allume le mode manette et pose le curseur sur Duel", async ({ page }) => {
  await poserUneManette(page);
  await seConnecter(page);

  await presser(page, START);
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");

  // Le curseur se pose sur le geste qu'on vient faire, pas sur le premier
  // bouton du document — qui est celui du volume.
  await expect(page.locator("html")).toHaveAttribute("data-gamepad", "on");
  await expect(page.locator('a[href="/duel"]')).toBeFocused();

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
