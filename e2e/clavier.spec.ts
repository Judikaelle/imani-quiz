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

test("les crans se manœuvrent au clavier", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel");

  // Le groupe est l'unique cible : ses crans sortent de la tabulation pour que
  // la manette ne voie qu'une chose à viser. Le clavier doit donc tout faire
  // depuis l'enveloppe, sans jamais atteindre un cran directement.
  const reglage = page.getByRole("radiogroup", { name: "Questions" });
  await reglage.focus();
  const choisi = async () => (await reglage.getByRole("radio", { checked: true }).textContent())?.trim();

  const depart = await choisi();
  await page.keyboard.press("ArrowRight");
  await expect.poll(choisi).not.toBe(depart);

  await page.keyboard.press("ArrowLeft");
  await expect.poll(choisi).toBe(depart);

  // Home et End vont aux extrémités, comme sur tout groupe de ce rôle.
  await page.keyboard.press("End");
  const fin = await choisi();
  await page.keyboard.press("Home");
  await expect.poll(choisi).not.toBe(fin);
});

/**
 * Le pas-à-pas n'a pas disparu : les modes de thèmes des Playoffs portent des
 * libellés — « Aléatoire par manche » — qui ne tiendront jamais en crans. Les
 * deux réglages coexistent, donc les deux se vérifient.
 */
test("le pas-à-pas des thèmes se manœuvre au clavier", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel/match");

  const reglage = page.getByRole("spinbutton").first();
  await reglage.focus();
  const depart = await reglage.getAttribute("aria-valuetext");

  await page.keyboard.press("ArrowRight");
  await expect(reglage).not.toHaveAttribute("aria-valuetext", depart ?? "");

  await page.keyboard.press("ArrowLeft");
  await expect(reglage).toHaveAttribute("aria-valuetext", depart ?? "");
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
