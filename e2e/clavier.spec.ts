import { expect, test } from "@playwright/test";
import { seConnecter } from "./parcours";

/**
 * Le jeu à la seule force du clavier.
 *
 * Rien ne le vérifiait, et il y avait de quoi : le réglage du nombre de
 * questions était focalisable et muet, la fenêtre de pause laissait la
 * tabulation s'échapper derrière elle, et le menu des matières abandonnait le
 * curseur au début du document en se refermant.
 */

test("le réglage à flèches se manœuvre au clavier", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel");

  const reglage = page.getByRole("spinbutton").first();
  await reglage.focus();
  const depart = await reglage.getAttribute("aria-valuetext");

  await page.keyboard.press("ArrowRight");
  await expect(reglage).not.toHaveAttribute("aria-valuetext", depart ?? "");

  await page.keyboard.press("ArrowLeft");
  await expect(reglage).toHaveAttribute("aria-valuetext", depart ?? "");

  // Home et End vont aux extrémités, comme sur tout réglage de ce rôle.
  await page.keyboard.press("End");
  const fin = await reglage.getAttribute("aria-valuetext");
  await page.keyboard.press("Home");
  await expect(reglage).not.toHaveAttribute("aria-valuetext", fin ?? "");
});

test("la fenêtre de pause garde le focus, et le rend en partant", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel");

  // On part d'un élément identifiable, pour vérifier qu'on y revient.
  const creer = page.getByRole("button", { name: "Créer un duel" });
  await creer.focus();

  await page.keyboard.press("Escape");
  const pause = page.getByRole("dialog");
  await expect(pause).toBeVisible();

  // Dix tabulations : sans piège, on serait sorti derrière la fenêtre depuis
  // longtemps, à activer des boutons qu'on ne voit pas.
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    await expect(pause.locator(":focus")).toHaveCount(1, { timeout: 5_000 });
  }

  await page.keyboard.press("Escape");
  await expect(pause).toHaveCount(0);
  await expect(creer).toBeFocused();
});

test("le menu des matières rend le focus à son bouton", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel");

  const declencheur = page.getByRole("button", { name: /Matières/ }).first();
  await declencheur.click();
  await expect(page.getByRole("checkbox").first()).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(declencheur).toBeFocused();
});

test("un duel se crée sans jamais toucher la souris", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel");

  // On atteint le bouton par tabulations seules, puis on l'active à Entrée.
  const contreLeBot = page.getByRole("button", { name: /Contre le bot/ });
  for (let i = 0; i < 30 && !(await contreLeBot.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(contreLeBot).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Salon" })).toBeVisible({ timeout: 30_000 });

  // Et la partie se lance de la même façon.
  const enPlace = page.getByRole("button", { name: "Je suis en place" });
  await enPlace.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("progressbar", { name: "Temps restant" })).toBeVisible({ timeout: 40_000 });
});
