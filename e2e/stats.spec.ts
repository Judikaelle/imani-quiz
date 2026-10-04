import { expect, test } from "@playwright/test";
import { jouerJusquAuProjecteur, partieContreUnBot, seConnecter } from "./parcours";

/**
 * L'écran de statistiques, une fois qu'il y a de quoi le remplir.
 *
 * Il comptait des victoires ; le barème, lui, pèse six choses par question et
 * aucune n'apparaissait. Ce parcours joue une partie et vérifie que le bilan
 * en tient compte — sans partie, la page ne montre rien et le test passerait
 * pour rien.
 */
test("le bilan montre d'où viennent les points", async ({ page }) => {
  test.setTimeout(180_000);
  await seConnecter(page, "Pierre", "pierre");
  await partieContreUnBot(page);
  await jouerJusquAuProjecteur(page);

  // Par l'ancienne adresse, celle du duel : un marque-page doit y mener encore.
  await page.goto("/duel/stats");
  await page.waitForURL("/statistiques", { timeout: 20_000 });
  await expect(page.getByText("Points par question")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { name: /D'où viennent tes points/ })).toBeVisible();

  // Les termes du barème, un par un : c'est ce que la page taisait.
  for (const terme of ["base", "bonnes réponses", "annonces", "vitesse", "séries", "temps perdu"]) {
    await expect(page.getByText(terme, { exact: true })).toBeVisible();
  }

  await expect(page.getByRole("heading", { name: /Ce que chaque matière rapporte/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Ce que tu annonces, matière par matière/ })).toBeVisible();
});
