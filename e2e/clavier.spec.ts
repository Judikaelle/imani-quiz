import { expect, test } from "@playwright/test";
import { ouvrirUnSalon, seConnecter } from "./parcours";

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
  await ouvrirUnSalon(page);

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
  await ouvrirUnSalon(page);

  // On part d'un élément identifiable, pour vérifier qu'on y revient.
  const creer = page.getByRole("button", { name: /Copier le lien/ });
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
  await ouvrirUnSalon(page);

  const declencheur = page.getByRole("button", { name: /Matières/ }).first();
  await declencheur.click();
  await expect(page.getByRole("checkbox").first()).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("checkbox")).toHaveCount(0);
  await expect(declencheur).toBeFocused();
});

test("une partie se règle et se lance sans jamais toucher la souris", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await ouvrirUnSalon(page);

  // Un bot à la table, réglé au clavier : sans adversaire, le salon ne
  // laisse pas lancer.
  const bots = page.getByRole("radiogroup", { name: "Bots à la table" });
  await bots.focus();
  await page.keyboard.press("ArrowRight");
  await expect(bots.getByRole("radio", { checked: true })).toHaveText("1");
  await expect(page.getByText("2/8 joueurs")).toBeVisible({ timeout: 20_000 });

  // On atteint le départ par tabulations seules, puis on l'active à Entrée :
  // il est sous les tuiles et la table.
  const depart = page.getByRole("button", { name: "Lancer la partie" });
  for (let i = 0; i < 40 && !(await depart.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press("Tab");
  }
  await expect(depart).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("progressbar", { name: "Temps restant" })).toBeVisible({ timeout: 40_000 });
});

test("les flèches parcourent le menu, et laissent défiler les pages qu'on lit", async ({ page }) => {
  // Elles ne déplaçaient le curseur qu'en Battle Royale : ailleurs, seule la
  // tabulation menait d'un bouton à l'autre (Pierre, 11 décembre 2026).
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/");
  const focus = () => page.evaluate(() => (document.activeElement as HTMLElement | null)?.innerText?.trim() ?? "");
  await page.keyboard.press("ArrowDown");
  await expect.poll(focus).not.toBe("");
  const premier = await focus();
  await page.keyboard.press("ArrowDown");
  await expect.poll(focus).not.toBe(premier);

  await page.goto("/mentions-legales");
  await page.keyboard.press("ArrowDown");
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
});
