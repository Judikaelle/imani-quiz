import { expect, test } from "@playwright/test";
import { duelContreLeBot, repondreFaux, seConnecter } from "./parcours";

/**
 * Le journal des erreurs, et ce qu'on peut en faire.
 *
 * L'écran se lisait sans se jouer. Or relire une réponse donne surtout
 * l'impression de la connaître — c'est de se la rappeler qui l'ancre. Ce
 * parcours vérifie donc les deux moitiés : que l'erreur est décrite pour ce
 * qu'elle est, certitude comprise, et qu'on peut la rejouer.
 */
test("une erreur se décrit, puis se rejoue", async ({ page }) => {
  test.setTimeout(180_000);
  await seConnecter(page, "Pierre", "pierre");
  await duelContreLeBot(page);
  await page.getByRole("button", { name: "Je suis en place" }).click();

  // Trois erreurs assénées : « B » rate à coup sûr sur le corpus des
  // parcours, et la certitude haute est ce que l'écran met en avant.
  for (let i = 0; i < 3; i++) await repondreFaux(page);

  await page.goto("/duel/erreurs");
  await expect(page.getByRole("heading", { name: "Mes erreurs" })).toBeVisible();

  // La certitude de l'erreur, que l'écran taisait : une croyance fausse et un
  // trou ne demandent pas le même travail.
  await expect(page.getByText("J'y crois").first()).toBeVisible({ timeout: 20_000 });

  // Et le filtre qui les isole.
  await page.getByRole("button", { name: /Annoncées haut/ }).click();
  await expect(page.getByText("J'y crois").first()).toBeVisible();

  // Le fait de l'explication ressort, plutôt que de se fondre dans la phrase.
  await expect(page.locator("strong").filter({ hasText: "90 % des cas" }).first()).toBeVisible();

  // Se rappeler plutôt que relire : la séance reprend ces questions-là.
  await page.getByRole("button", { name: /Rejouer/ }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });
  await expect(page.locator('[data-testid="proposition"]:enabled').first()).toBeVisible({ timeout: 40_000 });
});
