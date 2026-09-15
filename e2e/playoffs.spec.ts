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

  // Le programme se choisit en crans, comme les autres réglages du jeu : les
  // deux modes sont à l'écran, et l'un ne cache plus l'autre derrière une
  // flèche — ce que le paragraphe devait dire à sa place.
  const programme = page.getByRole("radiogroup", { name: "Le programme" });
  await expect(programme).toBeVisible();

  await programme.getByRole("radio", { name: "Je choisis" }).click();
  await expect(programme.getByRole("radio", { checked: true })).toHaveText("Je choisis");

  // Une ligne par manche du format retenu, BO3 par défaut.
  await expect(page.getByText("Manche 1")).toBeVisible();
  await expect(page.getByText("Manche 3")).toBeVisible();
});
