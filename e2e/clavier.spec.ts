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
  await page.goto("/multi");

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

test("la fenêtre de pause garde le focus, et le rend en partant", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/multi");

  // On part d'un élément identifiable, pour vérifier qu'on y revient.
  const creer = page.getByRole("button", { name: /Lancer la partie/ });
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
  await page.goto("/multi");

  const declencheur = page.getByRole("button", { name: /Matières/ }).first();
  await declencheur.click();
  await expect(page.getByRole("checkbox").first()).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(declencheur).toBeFocused();
});

test("une partie se crée et se lance sans jamais toucher la souris", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/multi");

  // Un bot à la table, réglé au clavier : sans adversaire, le salon ne
  // laisse pas lancer.
  const bots = page.getByRole("radiogroup", { name: "Bots à la table" });
  await bots.focus();
  await page.keyboard.press("ArrowRight");
  await expect(bots.getByRole("radio", { checked: true })).toHaveText("1");

  // On atteint le bouton par tabulations seules, puis on l'active à Entrée.
  // En remontant : depuis l'affiche (27 octobre 2026), la porte est au-dessus
  // des réglages.
  const lancer = page.getByRole("button", { name: /Lancer la partie/ });
  for (let i = 0; i < 30 && !(await lancer.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Shift+Tab");
  }
  await expect(lancer).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Salon" })).toBeVisible({ timeout: 30_000 });

  // Et la partie se lance de la même façon.
  const depart = page.getByRole("button", { name: "Lancer la partie" });
  await depart.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("progressbar", { name: "Temps restant" })).toBeVisible({ timeout: 40_000 });
});
