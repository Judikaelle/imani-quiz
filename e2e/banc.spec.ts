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

/**
 * Régler une couleur doit peindre la scène, pas seulement le champ.
 *
 * L'apparence vivait dans un profil que seule la couche des macarons lisait :
 * on pouvait changer une teinte et ne rien voir bouger, ce qui est la pire
 * façon de régler — on croit que le réglage ne sert à rien, alors qu'il n'est
 * simplement pas branché.
 */
test("une couleur réglée au banc peint le vrai projecteur", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=banc");
  await expect(page.getByText("La bonne réponse")).toBeVisible({ timeout: 20_000 });

  const peinte = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("*")].some((e) => getComputedStyle(e).borderColor === "rgb(255, 0, 0)"),
    );
  expect(await peinte()).toBe(false);

  await page.getByLabel("ta couleur").fill("rgb(255, 0, 0)");
  await expect.poll(peinte, { timeout: 10_000, message: "la teinte n'a pas atteint la scène" }).toBe(true);
});

/**
 * Survoler un bloc de la vraie scène désigne le réglage qui le pilote.
 *
 * C'est le sens qui manquait : la scène schématique savait le faire, et la
 * remplacer par le vrai projecteur aurait fait régler à l'aveugle — on cherche
 * un réglage de deux façons, en descendant la liste ou en regardant l'écran et
 * en trouvant que quelque chose traîne.
 */
test("survoler un bloc du vrai projecteur désigne son réglage", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=banc");
  const enonce = page.locator('[data-bloc="enonce"]');
  await expect(enonce).toBeVisible({ timeout: 20_000 });

  // Visibles seulement : la scène schématique porte les mêmes marques, mais
  // elle est masquée tant qu'on regarde la vraie, et les compter reviendrait
  // à se féliciter de ce qu'on ne voit pas.
  const designes = page.locator(".banc-vise:visible");
  await expect(designes).toHaveCount(0);

  await enonce.hover();
  // Le réglage désigné s'allume dans le panneau : c'est la même marque que
  // celle de la scène schématique, et elle ne s'allume que sur visée.
  await expect(designes.first()).toBeVisible({ timeout: 10_000 });
});
