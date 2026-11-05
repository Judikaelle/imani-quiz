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

  // La partie est dans l'Historique, onglet Parties : sa ligne mène à son classement.
  await page.goto("/historique");
  await expect(page.getByRole("link", { name: "Parties" })).toHaveAttribute("aria-current", "page");
  const ligne = page.locator('[data-partie="multi"] a').first();
  await expect(ligne).toBeVisible({ timeout: 30_000 });
  await expect(ligne).toHaveAttribute("href", /^\/multi\/[^/]+$/);

  // Par l'ancienne adresse, celle du duel : un marque-page doit mener encore
  // aux statistiques, devenues un onglet de l'Historique (30 octobre 2026).
  await page.goto("/duel/stats");
  await page.waitForURL("/historique/statistiques", { timeout: 20_000 });
  await expect(page.getByRole("link", { name: "Statistiques" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Points par question")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { name: /D'où viennent tes points/ })).toBeVisible();

  // Les termes du barème, un par un : c'est ce que la page taisait.
  for (const terme of ["base", "bonnes réponses", "annonces", "vitesse", "séries", "temps perdu"]) {
    await expect(page.getByText(terme, { exact: true })).toBeVisible();
  }

  await expect(page.getByRole("heading", { name: /Ce que chaque matière rapporte/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Ce que tu annonces, matière par matière/ })).toBeVisible();
});
