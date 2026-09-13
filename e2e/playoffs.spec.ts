import { expect, test } from "@playwright/test";
import { seConnecter } from "./parcours";

/**
 * Le choix du thème manche par manche.
 *
 * Il existait, mais rien ne disait qu'il existait : le sélecteur affiche
 * « Aléatoire par manche » et il faut deviner qu'un troisième choix se cache
 * deux crans plus loin. Ce parcours garantit que le chemin reste praticable —
 * et l'invite qui le désigne, lisible.
 */
test("le mode « Je choisis » ouvre une ligne par manche", async ({ page }) => {
  // Un compte ordinaire : le compte de démonstration ne charge aucun thème.
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel/match");

  // Le réglage vit maintenant dans le panneau « Le programme », et non plus
  // dans un <label> nommé « Thèmes » : c'est le pas-à-pas lui-même qu'on vise,
  // par son rôle, ce qui ne dépend plus de l'enveloppe qui le porte.
  const themes = page.getByRole("spinbutton").filter({ hasText: /Aléatoire|Un seul thème|Je choisis/ });
  await expect(themes).toBeVisible();

  await expect(page.getByText(/pour les fixer/)).toBeVisible();

  for (let i = 0; i < 4; i++) {
    if ((await themes.textContent())?.includes("Je choisis")) break;
    await themes.getByLabel("Valeur suivante").click();
  }
  await expect(themes).toContainText("Je choisis");

  // Une ligne par manche du format retenu, BO3 par défaut.
  await expect(page.getByText("Manche 1")).toBeVisible();
  await expect(page.getByText("Manche 3")).toBeVisible();
});
