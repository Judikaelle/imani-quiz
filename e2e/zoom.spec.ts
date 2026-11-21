import { expect, test } from "@playwright/test";
import { cran, seConnecter } from "./parcours";

/**
 * À 200 % sur un écran de 1280 × 720, la page fait 640 × 360 pixels CSS.
 *
 * L'audit d'accessibilité du 20 novembre 2026 l'a relevé : à ce zoom, la
 * seconde rangée de propositions arrivait sous le bas de l'écran au départ
 * du chrono, et le panneau de certitude — qui seul engage la réponse et
 * arrête la saignée — s'ouvrait plus bas encore, sans que rien ne l'amène à
 * la vue après un clic à la souris. On commençait ses dix secondes en
 * faisant défiler.
 */
test.use({ viewport: { width: 640, height: 360 } });

test("à 200 %, les propositions puis la certitude arrivent dans la vue", async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page);
  await page.goto("/solo");
  await cran(page, "Questions", "5").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });

  const propositions = page.locator('[data-testid="proposition"]:enabled');
  await expect(propositions.first()).toBeVisible({ timeout: 40_000 });
  // Sans défiler : toute la grille, la dernière proposition comprise.
  await expect(propositions.last()).toBeInViewport({ timeout: 5_000 });

  // Un clic à la souris — Playwright fait défiler jusqu'à la proposition,
  // pas plus loin. La certitude doit venir d'elle-même.
  await propositions.first().click();
  await expect(page.getByTestId("certitude").first()).toBeInViewport({ timeout: 5_000 });
  await expect(page.getByTestId("certitude").last()).toBeInViewport();
});

test("à 200 %, en royale à cinquante, la question passe avant la bande des figures", async ({ page }) => {
  test.setTimeout(150_000);
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/royale");
  await expect(page.getByRole("heading", { name: /Salon/ })).toBeVisible({ timeout: 40_000 });
  await cran(page, "Temps par question", "10 s").click();
  await cran(page, "Bots à la table", "49").click();
  await expect(page.getByText("50/50 joueurs")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Lancer la royale" }).click();

  // La bande des cinquante figures faisait cinq rangées au-dessus de la
  // question : l'énoncé, puis les propositions, tombaient sous le bas de l'écran.
  const propositions = page.locator('[data-testid="proposition"]:enabled');
  await expect(propositions.first()).toBeAttached({ timeout: 60_000 });
  await expect(propositions.last()).toBeInViewport({ timeout: 5_000 });
  await expect(page.locator('[data-colonne="bande"]')).toBeVisible();
});
