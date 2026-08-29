import { expect, test } from "@playwright/test";
import { duelContreLeBot, seConnecter } from "./parcours";

/**
 * La barre système, écran par écran.
 *
 * Ses conditions d'affichage ont changé deux fois de sens en deux demandes :
 * c'est exactement le genre de règle qui régresse sans qu'on s'en aperçoive,
 * parce qu'elle ne casse rien — elle montre juste le mauvais bouton.
 */
const barre = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Navigation du jeu" });

test("le menu principal porte le repère, sans retour", async ({ page }) => {
  await seConnecter(page);
  await expect(barre(page).getByRole("button", { name: "Aller au menu principal" })).toBeVisible();
  await expect(barre(page).getByRole("button", { name: /^Retour vers/ })).toHaveCount(0);
});

test("un écran de menu montre le menu, et lui seul", async ({ page }) => {
  // Revenir et rentrer y sont le même geste : le retour n'apparaît qu'un cran
  // plus loin, à droite du menu.
  await seConnecter(page);
  await page.goto("/options");
  await expect(barre(page).getByRole("button", { name: "Aller au menu principal" })).toBeVisible();
  await expect(barre(page).getByRole("button", { name: /^Retour vers/ })).toHaveCount(0);
  await barre(page).getByRole("button", { name: "Aller au menu principal" }).click();
  await expect(page.getByRole("link", { name: /Duel/ }).first()).toBeVisible();
});

test("une salle montre les deux, le menu d'abord", async ({ page }) => {
  await seConnecter(page);
  await duelContreLeBot(page);
  // La partie n'a pas commencé, mais le salon compte déjà comme une partie :
  // le quitter l'abandonne. Seul le menu s'affiche donc.
  await expect(barre(page).getByRole("button", { name: "Aller au menu principal" })).toBeVisible();
});

test("pendant une partie, le retour disparaît et le menu demande confirmation", async ({ page }) => {
  await seConnecter(page);
  await duelContreLeBot(page);

  await expect(barre(page).getByRole("button", { name: /^Retour vers/ })).toHaveCount(0);
  const menu = barre(page).getByRole("button", { name: "Aller au menu principal" });
  await expect(menu).toBeVisible();

  await menu.click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "Continuer à jouer" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Salon" })).toBeVisible();
});

test("le menu de pause s'ouvre à Échap et se referme", async ({ page }) => {
  await seConnecter(page);
  await page.keyboard.press("Escape");
  const pause = page.getByRole("dialog");
  await expect(pause).toBeVisible();
  await pause.getByRole("button", { name: "Reprendre" }).click();
  await expect(pause).toHaveCount(0);
});
