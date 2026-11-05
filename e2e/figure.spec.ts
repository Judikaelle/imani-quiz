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

/**
 * La porte de l'atelier : « Garder cette figure », ou « Fermer » quand la
 * figure n'a pas changé. Les deux moteurs jouent ce fichier en même temps, sur
 * les mêmes comptes : l'un peut avoir déjà gardé la figure que l'autre compose,
 * et la porte dit alors « Fermer » — ce qui revient au même pour la suite.
 */
const porte = (page: Page) => atelier(page).locator("[data-atelier-garder]");

async function choisir(page: Page, categorie: string, option: string) {
  await atelier(page).getByRole("tab", { name: categorie }).click();
  await atelier(page).getByRole("button", { name: option, exact: true }).click();
  await expect(atelier(page).getByRole("button", { name: option, exact: true })).toHaveAttribute("aria-pressed", "true");
}

/**
 * Les demandes de Pierre du 28 octobre 2026 : la figure de la barre système
 * bouge, l'atelier se referme d'un clic à côté ou sur sa croix, et les
 * touches de la manette n'y paraissent qu'à qui en tient une — sans manette,
 * ce sont celles du clavier.
 */
test("l'atelier se referme d'un clic à côté ou sur sa croix, et ne montre la manette qu'à qui s'en sert", async ({ page }) => {
  await seConnecter(page);
  const bouton = page.getByRole("button", { name: "Ta figure : ouvrir l'atelier" });
  await expect(bouton.locator(".figure-svg--vivante")).toHaveCount(1);

  await bouton.click();
  await expect(atelier(page)).toBeVisible();
  // Sans manette : R et Échap, ni Y, ni B, ni Start. Et rien n'a changé : la
  // porte dit « Fermer ».
  await expect(atelier(page).getByRole("button", { name: "Fermer", exact: true })).toBeVisible();
  await expect(atelier(page).getByRole("button", { name: "R Au hasard", exact: true })).toBeVisible();
  await expect(atelier(page).getByText("Start", { exact: true })).toBeHidden();

  // Un clic dans la fenêtre la laisse ouverte ; à côté, il la referme.
  await atelier(page).getByRole("heading", { name: "Ta figure" }).click();
  await expect(atelier(page)).toBeVisible();
  // Le clic à côté se donne à la souris, sans les vérifications d'un clic sur
  // un élément : il part donc tel quel, même pendant la transition d'arrivée
  // sur le menu, qui court encore à cet instant. Il s'y est perdu une fois, au
  // hook du 28 octobre 2026, en Chromium — l'atelier était resté ouvert. On
  // attend la fin de la transition, comme le ferait n'importe qui. Firefox,
  // qui n'expose pas `activeViewTransition`, passe aussitôt.
  await page.waitForFunction(() => !(document as Document & { activeViewTransition?: unknown }).activeViewTransition);
  await page.mouse.click(12, 360);
  await expect(atelier(page)).toHaveCount(0);

  // La croix aussi.
  await bouton.click();
  await atelier(page).getByRole("button", { name: "Fermer l'atelier" }).click();
  await expect(atelier(page)).toHaveCount(0);
});

/**
 * Quitter une figure modifiée sans la garder demande confirmation (Pierre,
 * 28 octobre 2026) — par Échap, par un clic à côté, par la croix. La
 * confirmation se quitte comme on y est entré, sans rien jeter.
 */
test("quitter une figure modifiée sans la garder demande confirmation", async ({ page }) => {
  await seConnecter(page, "Hésitante");
  const bouton = page.getByRole("button", { name: "Ta figure : ouvrir l'atelier" });
  await bouton.click();
  await atelier(page).getByRole("tab", { name: "Forme" }).click();
  const avant = (await atelier(page).getByRole("button", { pressed: true }).first().getAttribute("aria-label")) ?? "";
  const autre = avant === "Nuage" ? "Rond" : "Nuage";
  await choisir(page, "Forme", autre);
  await expect(atelier(page).getByRole("button", { name: "Garder cette figure", exact: true })).toBeVisible();

  // Échap demande confirmation, et y revient : la figure changée est toujours là.
  const confirmation = page.getByRole("alertdialog", { name: /Quitter sans garder/ });
  await page.keyboard.press("Escape");
  await expect(confirmation).toBeVisible();
  await expect(confirmation.getByRole("button", { name: "Continuer à la modifier" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(confirmation).toHaveCount(0);
  await expect(atelier(page).getByRole("button", { name: autre, exact: true })).toHaveAttribute("aria-pressed", "true");

  // Un clic à côté pose la même question ; « Quitter sans garder » referme sans écrire.
  await page.waitForFunction(() => !(document as Document & { activeViewTransition?: unknown }).activeViewTransition);
  await page.mouse.click(12, 360);
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole("button", { name: "Quitter sans garder" }).click();
  await expect(atelier(page)).toHaveCount(0);
  await bouton.click();
  await atelier(page).getByRole("tab", { name: "Forme" }).click();
  await expect(atelier(page).getByRole("button", { name: avant, exact: true })).toHaveAttribute("aria-pressed", "true");

  // La croix aussi ; « Garder et fermer » garde.
  await choisir(page, "Forme", autre);
  await atelier(page).getByRole("button", { name: "Fermer l'atelier" }).click();
  await confirmation.getByRole("button", { name: "Garder et fermer" }).click();
  await expect(atelier(page)).toHaveCount(0);
  await bouton.click();
  await atelier(page).getByRole("tab", { name: "Forme" }).click();
  await expect(atelier(page).getByRole("button", { name: autre, exact: true })).toHaveAttribute("aria-pressed", "true");
});

test("la figure se compose dans l'atelier, se garde, et suit le compte sur un autre appareil", async ({ browser }) => {
  const premier = await browser.newContext();
  const page = await premier.newPage();
  await seConnecter(page, "Tony", "tony");

  // Depuis la barre système, en haut à droite.
  await page.getByRole("button", { name: "Ta figure : ouvrir l'atelier" }).click();
  await expect(atelier(page)).toBeVisible();
  await choisir(page, "Forme", "Étoile");
  await choisir(page, "Couleur", "Menthe");
  await porte(page).click();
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

  // Annuler ne garde rien — après confirmation, puisque la figure a changé.
  await choisir(ailleurs, "Forme", "Nuage");
  await atelier(ailleurs).getByRole("button", { name: /Annuler/ }).click();
  await ailleurs.getByRole("alertdialog").getByRole("button", { name: "Quitter sans garder" }).click();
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
  await porte(page).click();
  await expect(atelier(page)).toHaveCount(0);

  await partieContreUnBot(page, { lancer: false });
  const places = page.getByRole("list", { name: "Places du salon" });
  await expect(places.getByRole("img", { name: "Fantôme orange" })).toBeVisible({ timeout: 20_000 });

  // L'emplacement B : « Modifier ma figure », qui écrit la partie et le compte.
  await page.getByRole("button", { name: "Modifier ma figure" }).click();
  await choisir(page, "Coiffe", "Hélice");
  await porte(page).click();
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
