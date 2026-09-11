import { expect, test } from "@playwright/test";
import { seConnecter } from "./parcours";

/**
 * Le banc d'essai montre le vrai projecteur.
 *
 * On ne règle bien que ce qu'on voit. Le banc dessinait sa propre scène — des
 * rectangles à la place des blocs — ce qui suffisait à placer des durées mais
 * ne disait pas ce que le projecteur en ferait. La scène schématique reste
 * accessible, parce qu'elle seule désigne au survol le réglage qui pilote
 * chaque bloc.
 */
test("le banc joue le vrai projecteur, et sait revenir au schéma", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=banc");

  // « La bonne réponse » n'existe que dans le composant du jeu : la scène
  // schématique, elle, écrit « bonne réponse » dans une bulle de couleur.
  await expect(page.getByText("La bonne réponse")).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: "Réelle" })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Réglage" }).click();
  await expect(page.getByText("La bonne réponse")).toHaveCount(0);
  await expect(page.getByText("mauvaise réponse").first()).toBeVisible();

  await page.getByRole("button", { name: "Réelle" }).click();
  await expect(page.getByText("La bonne réponse")).toBeVisible();
});
