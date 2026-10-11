import { expect, type Page, test } from "@playwright/test";
import { partieContreUnBot, seConnecter } from "./parcours";

/**
 * L'atelier des figures (11 octobre 2026) : on compose sa figure, on la
 * garde, et elle suit le compte — d'un appareil à l'autre, et jusque dans le
 * salon.
 *
 * Tony plutôt qu'un compte de démonstration : une démonstration change de nom
 * à chaque connexion, et c'est précisément le compte qu'il faut retrouver sur
 * le second appareil. Les autres parcours qui le prennent ne regardent pas sa
 * figure.
 */
const atelier = (page: Page) => page.getByRole("dialog", { name: "Ta figure" });

async function choisir(page: Page, categorie: string, option: string) {
  await atelier(page).getByRole("tab", { name: categorie }).click();
  await atelier(page).getByRole("button", { name: option, exact: true }).click();
  await expect(atelier(page).getByRole("button", { name: option, exact: true })).toHaveAttribute("aria-pressed", "true");
}

test("la figure se compose dans l'atelier, se garde, et suit le compte sur un autre appareil", async ({ browser }) => {
  const premier = await browser.newContext();
  const page = await premier.newPage();
  await seConnecter(page, "Tony", "tony");

  // Depuis la barre système, en haut à droite.
  await page.getByRole("button", { name: "Ta figure : ouvrir l'atelier" }).click();
  await expect(atelier(page)).toBeVisible();
  await choisir(page, "Forme", "Étoile");
  await choisir(page, "Couleur", "Menthe");
  await atelier(page).getByRole("button", { name: /Garder cette figure/ }).click();
  await expect(atelier(page)).toHaveCount(0);

  // Un autre appareil : la même figure, lue dans le compte.
  const second = await browser.newContext();
  const ailleurs = await second.newPage();
  await seConnecter(ailleurs, "Tony", "tony");
  await ailleurs.getByRole("button", { name: "Ta figure : ouvrir l'atelier" }).click();
  await atelier(ailleurs).getByRole("tab", { name: "Forme" }).click();
  await expect(atelier(ailleurs).getByRole("button", { name: "Étoile", exact: true })).toHaveAttribute("aria-pressed", "true");
  await atelier(ailleurs).getByRole("tab", { name: "Couleur" }).click();
  await expect(atelier(ailleurs).getByRole("button", { name: "Menthe", exact: true })).toHaveAttribute("aria-pressed", "true");

  // Annuler ne garde rien.
  await choisir(ailleurs, "Forme", "Nuage");
  await atelier(ailleurs).getByRole("button", { name: /Annuler/ }).click();
  await expect(atelier(ailleurs)).toHaveCount(0);
  await ailleurs.reload();
  await ailleurs.getByRole("button", { name: "Ta figure : ouvrir l'atelier" }).click();
  await atelier(ailleurs).getByRole("tab", { name: "Forme" }).click();
  await expect(atelier(ailleurs).getByRole("button", { name: "Étoile", exact: true })).toHaveAttribute("aria-pressed", "true");

  await Promise.all([premier.close(), second.close()]);
});

test("au salon, on s'assoit avec la figure de son compte, et on la retouche sur place", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.getByRole("button", { name: "Ta figure : ouvrir l'atelier" }).click();
  await choisir(page, "Forme", "Fantôme");
  await choisir(page, "Couleur", "Orange");
  await choisir(page, "Coiffe", "Aucune");
  await choisir(page, "Accessoire", "Aucun");
  await atelier(page).getByRole("button", { name: /Garder cette figure/ }).click();
  await expect(atelier(page)).toHaveCount(0);

  await partieContreUnBot(page, { lancer: false });
  const places = page.getByRole("list", { name: "Places du salon" });
  await expect(places.getByRole("img", { name: "Fantôme orange" })).toBeVisible({ timeout: 20_000 });

  // L'emplacement B : « Modifier ma figure », qui écrit la partie et le compte.
  await page.getByRole("button", { name: "Modifier ma figure" }).click();
  await choisir(page, "Coiffe", "Hélice");
  await atelier(page).getByRole("button", { name: /Garder cette figure/ }).click();
  await expect(places.getByRole("img", { name: "Fantôme orange, hélice" })).toBeVisible({ timeout: 20_000 });
});

test("l'atelier se pilote au clavier : Q et E changent de catégorie, Échap annule", async ({ page }) => {
  await seConnecter(page, "Clavière");
  await page.getByRole("button", { name: "Ta figure : ouvrir l'atelier" }).click();
  // Il s'ouvre sur la forme, le curseur sur son onglet.
  await expect(atelier(page).getByRole("tab", { name: "Forme" })).toBeFocused();
  await page.keyboard.press("e");
  await expect(atelier(page).getByRole("tab", { name: "Yeux" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("q");
  await page.keyboard.press("q");
  await expect(atelier(page).getByRole("tab", { name: "Couleur" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Escape");
  await expect(atelier(page)).toHaveCount(0);
});
