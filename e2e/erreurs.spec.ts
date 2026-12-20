import { expect, test } from "@playwright/test";
import { finDePartie, partieContreUnBot, repondreFaux, seConnecter } from "./parcours";

/**
 * Le journal des erreurs, et ce qu'on peut en faire.
 *
 * L'écran se lisait sans se jouer. Or relire une réponse donne surtout
 * l'impression de la connaître — c'est de se la rappeler qui l'ancre. Ce
 * parcours vérifie donc les deux moitiés : que l'erreur est décrite pour ce
 * qu'elle est, certitude comprise, et qu'on peut la rejouer.
 */
test("une erreur se décrit, puis se rejoue", async ({ page }) => {
  test.setTimeout(180_000);
  await seConnecter(page, "Pierre", "pierre");
  await partieContreUnBot(page);
  const partie = new URL(page.url()).pathname;

  // Cinq erreurs assénées : « B » rate à coup sûr sur le corpus des
  // parcours, et la certitude haute est ce que l'écran met en avant. La
  // partie entière, et non trois questions comme en duel : une partie à
  // plusieurs ne livre ses verdicts qu'une fois finie, et Mes erreurs avec.
  for (let i = 0; i < 5; i++) await repondreFaux(page);
  await expect(finDePartie(page)).toBeVisible({ timeout: 45_000 });

  // Sous le classement, chaque question dit ma réponse — fausse ici — et la
  // carte ratée porte son liseré (1er novembre 2026).
  await page.getByRole("button", { name: "Passer au classement" }).click();
  await expect(page.locator('[data-question-de-fin="fausse"]').first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("[data-ma-reponse]").first()).toContainText("✗");

  // Cinq erreurs annoncées « J'y crois » : chacune rapporte un autocollant —
  // « Pari perdu », ou « Hécatombe » si le bot s'est trompé aussi. Le
  // classement les annonce, et l'album les a rangés (30 octobre 2026).
  const bandeau = page.getByRole("region", { name: "Pour ton album" });
  await expect(bandeau).toBeVisible({ timeout: 30_000 });
  await bandeau.getByRole("link", { name: "Voir l'album" }).click();
  await page.waitForURL("/historique/album", { timeout: 20_000 });
  await expect(page.locator("[data-case][data-remplie]").first()).toBeVisible({ timeout: 20_000 });
  expect(Number(await page.locator("[data-album-remplies]").getAttribute("data-album-remplies"))).toBeGreaterThanOrEqual(1);

  // La partie se rouvre depuis l'Historique, et le retour y ramène — il
  // menait à Jouer (1er novembre 2026).
  await page.goto("/historique");
  // La sienne, pas la première de la liste : d'autres parcours jouent sous ce compte, et leur séance en cours n'a pas de retour.
  await page.locator(`a[href^="${partie}?depuis=historique"]`).first().click();
  await page.waitForURL(/depuis=historique/, { timeout: 20_000 });
  await page.getByRole("button", { name: "Retour vers Historique" }).click();
  await page.waitForURL("/historique", { timeout: 20_000 });

  // L'ancienne adresse mène aux erreurs, devenues un filtre de l'onglet
  // Questions (1er novembre 2026).
  await page.goto("/erreurs");
  await page.waitForURL("/historique/questions?filtre=ratees", { timeout: 20_000 });
  await expect(page.getByRole("heading", { name: "Questions" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Mes erreurs/ })).toHaveAttribute("aria-pressed", "true");

  // Son onglet dit combien il en reste à revoir (30 octobre 2026) — au
  // moins les cinq de la partie : d'autres parcours jouent sous ce compte.
  const pastille = page.getByRole("link", { name: /^Questions\s*\d+ à revoir$/ }).locator("[data-a-revoir]");
  await expect(pastille).toBeVisible({ timeout: 20_000 });
  expect(Number(await pastille.getAttribute("data-a-revoir"))).toBeGreaterThanOrEqual(5);

  // La certitude de l'erreur, que l'écran taisait : une croyance fausse et un
  // trou ne demandent pas le même travail.
  await expect(page.getByText("J'y crois").first()).toBeVisible({ timeout: 20_000 });

  // Et le filtre qui les isole.
  await page.getByRole("button", { name: /Annoncées haut/ }).click();
  await expect(page.getByText("J'y crois").first()).toBeVisible();

  // Le fait de l'explication ressort, plutôt que de se fondre dans la phrase.
  await expect(page.locator("strong").filter({ hasText: "90 % des cas" }).first()).toBeVisible();

  // Se rappeler plutôt que relire : la séance reprend ces questions-là.
  await page.getByRole("button", { name: /Rejouer/ }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });
  await expect(page.locator('[data-testid="proposition"]:enabled').first()).toBeVisible({ timeout: 40_000 });
});

/**
 * Se tromper sur la question la plus longue du corpus.
 *
 * Le parcours ci-dessus vise la proposition « B » pour rater à coup sûr. La
 * question longue, elle, propose des phrases entières : elle n'avait pas de
 * « B », et le parcours échouait le jour où le tirage la sortait — ce qui est
 * arrivé en intégration continue, sous Firefox, sans rien avoir à dire sur le
 * jeu.
 *
 * On ne laisse donc plus le hasard décider : cette question-ci s'ouvre par le
 * mode debug, et le geste doit marcher sur elle comme sur les autres. Depuis
 * le retrait du duel (4 octobre 2026), « Jouer cette question » ouvre une
 * séance d'Entraînement : l'erreur se lit sur le corrigé, qui arrive aussitôt.
 */
test("on se trompe aussi sur la question la plus longue", async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=contenu");
  await page.getByPlaceholder(/Chercher dans l'énoncé/).fill("homéotherme");
  await page.getByPlaceholder(/Chercher dans l'énoncé/).press("Enter");
  await page.waitForURL(/q=hom/, { timeout: 20_000 });

  // La liste filtrée avant de cliquer : l'adresse change avant que la liste
  // ne se redessine, et la première fiche venue serait une question courte —
  // où « B » existe aussi.
  const fiche = page.locator("details").first();
  await expect(fiche).toContainText("homéotherme", { timeout: 20_000 });
  await fiche.click();
  await fiche.getByRole("button", { name: "Jouer cette question" }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });

  // « poïkilotherme (ectotherme) » n'est que dans l'énoncé : c'est bien la
  // question longue qui est à l'écran.
  await expect(page.getByText(/poïkilotherme \(ectotherme\)/).first()).toBeVisible({ timeout: 40_000 });

  const fausse = page
    .locator('[data-testid="proposition"]:enabled')
    .filter({ hasText: /^B[)\s]/ })
    .first();
  await expect(fausse).toBeVisible({ timeout: 40_000 });
  await fausse.click();
  await page.getByTestId("certitude").filter({ hasText: /J'y crois/ }).click();
  await expect(page.getByText(/Raté/).first()).toBeVisible({ timeout: 20_000 });
});
