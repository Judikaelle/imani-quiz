import { expect, test } from "@playwright/test";
import { cran, seConnecter } from "./parcours";

/**
 * Signaler une question, et dire pourquoi à la fin.
 *
 * Deux moments que rien ne reliait : on levait le drapeau en pleine question,
 * sans que l'écran dise que c'était pris, et la carte qui demandait pourquoi
 * attendait tout en bas du récapitulatif, où elle se manquait. Ce parcours
 * tient les deux bouts — l'annonce au moment du clic, la fenêtre à l'arrivée.
 */
test("un drapeau levé s'annonce, et la fin demande pourquoi", async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page);

  await page.goto("/solo");
  await cran(page, "Questions", "5").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });

  const proposition = page.locator('[data-testid="proposition"]:enabled').first();
  await expect(proposition).toBeVisible({ timeout: 40_000 });

  // 1. Le drapeau le dit.
  await page.locator("[data-signaler]").first().click();
  const annonce = page.locator("[data-annonce-signalement]");
  await expect(annonce).toBeVisible({ timeout: 10_000 });
  await expect(annonce).toContainText("Question signalée");
  await expect(annonce).toContainText("à la fin de la partie");

  // 2. Et elle s'en va toute seule — sans rien à fermer.
  await expect(annonce).toBeHidden({ timeout: 10_000 });

  // On termine la séance.
  await proposition.click();
  await page.getByTestId("certitude").first().click();
  const bilan = page.getByRole("heading", { name: "Séance terminée" });
  for (let i = 0; i < 8; i++) {
    await page.getByRole("button", { name: /Question suivante|Voir le bilan/ }).click();
    await expect(proposition.or(bilan).first()).toBeVisible({ timeout: 40_000 });
    if (await bilan.isVisible()) break;
    await proposition.click();
    await page.getByTestId("certitude").first().click();
  }
  await page.waitForURL(/\/solo\/[0-9a-f-]+\/recap$/, { timeout: 30_000 });

  // 3. La fenêtre s'ouvre d'elle-même : c'est tout l'objet du changement.
  const fenetre = page.getByRole("dialog");
  await expect(fenetre).toBeVisible({ timeout: 20_000 });
  await expect(fenetre).toContainText("Tes signalements (1)");

  // 4. « Plus tard » la referme, et le bouton la rouvre.
  await fenetre.getByRole("button", { name: "Plus tard" }).click();
  await expect(fenetre).toBeHidden({ timeout: 10_000 });
  await page.locator("[data-ouvrir-signalements]").click();
  await expect(page.getByRole("dialog")).toBeVisible({ timeout: 10_000 });

  // 5. « Envoyer » le confirme sur un écran à part, puis, faute d'autre
  //    signalement, la fenêtre se referme d'elle-même : elle restait ouverte,
  //    les champs remplis, avec un « Merci » glissé à côté du bouton.
  //    Une raison est exigée : un motif en un clic suffit.
  await page.getByRole("dialog").getByRole("button", { name: "La réponse est fausse" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Envoyer" }).click();
  const validation = page.locator("[data-signalement-envoye]");
  await expect(validation).toBeVisible({ timeout: 10_000 });
  await expect(validation).toContainText("Signalement envoyé");
  await expect(validation).toContainText("C'était le dernier");
  await expect(page.getByRole("dialog")).toBeHidden({ timeout: 10_000 });
});
