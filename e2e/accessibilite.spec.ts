import { expect, test } from "@playwright/test";
import { aller, attendreAdresse, cran, seConnecter } from "./parcours";

/**
 * Options › Accessibilité, et l'Entraînement sans limite.
 *
 * Ce qui se règle ici agit sur tout le jeu, avant même l'hydratation (le
 * script d'apparence) : un réglage qui s'écrit sans se poser sur <html> ne
 * ferait rien, et rien ne le dirait.
 */
test("la rubrique Accessibilité règle la taille du texte et la police", async ({ page }) => {
  await seConnecter(page);
  await aller(page, "/options");
  await page.getByRole("button", { name: /Accessibilité/ }).click();
  await page.getByRole("button", { name: "200 %" }).click();
  await page.getByRole("button", { name: /Luciole/ }).click();
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-taille-texte", "200");
  await expect(html).toHaveAttribute("data-police", "luciole");
  // Et ça tient au rechargement : le script d'avant hydratation le repose.
  await page.reload();
  await expect(html).toHaveAttribute("data-taille-texte", "200");
  await expect(html).toHaveAttribute("data-police", "luciole");
  // Le panneau rouvre sur le son ; la rubrique se rouvre d'un clic.
  await page.getByRole("button", { name: /Accessibilité/ }).click();
  await expect(page.getByRole("button", { name: /Luciole/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("link", { name: /Tout ce que le jeu fait pour l'accessibilité/ })).toBeVisible();
});

test("une séance sans limite n'a ni barre de temps, ni décompte", async ({ page }) => {
  test.setTimeout(90_000);
  await seConnecter(page);
  await aller(page, "/solo");
  await cran(page, "Temps de réponse", "Sans limite").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await attendreAdresse(page, /\/solo\/[0-9a-f-]+$/, 60_000);
  await expect(page.locator('[data-testid="proposition"]:enabled').first()).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText("Sans limite de temps : la question attend ta réponse.")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Temps restant" })).toHaveCount(0);
});
