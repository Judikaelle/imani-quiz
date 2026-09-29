import { expect, test } from "@playwright/test";
import { duelContreLeBot, repondreFaux, seConnecter } from "./parcours";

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
  await duelContreLeBot(page);
  await page.getByRole("button", { name: "Je suis en place" }).click();

  // Trois erreurs assénées : « B » rate à coup sûr sur le corpus des
  // parcours, et la certitude haute est ce que l'écran met en avant.
  for (let i = 0; i < 3; i++) await repondreFaux(page);

  await page.goto("/duel/erreurs");
  await expect(page.getByRole("heading", { name: "Mes erreurs" })).toBeVisible();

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
 * mode debug, et le geste doit marcher sur elle comme sur les autres.
 *
 * L'erreur se lit sur le récapitulatif de CE duel, pas dans « Mes erreurs » :
 * une question jouée depuis le debug en est tenue à l'écart depuis la 0.45.2
 * (lib/debug/parties-debug.test.ts). Le parcours l'y cherchait, et ne passait
 * que si une autre partie avait déjà raté pour de vrai une question longue de
 * même énoncé : joué seul sur une base de parcours neuve, il échouait à coup
 * sûr ; avec le reste du fichier, selon le tirage du parcours d'avant.
 * Ne pas y affirmer non plus son ABSENCE : la base des parcours est partagée,
 * et d'autres parcours ratent ces questions-là au hasard.
 */
test("on se trompe aussi sur la question la plus longue", async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=corpus");
  await page.getByPlaceholder(/Chercher dans l'énoncé/).fill("homéotherme");
  await page.getByPlaceholder(/Chercher dans l'énoncé/).press("Enter");
  await page.waitForURL(/q=hom/, { timeout: 20_000 });

  // La liste filtrée avant de cliquer, comme dans les jumeaux de duel.spec.ts :
  // l'adresse change avant que la liste ne se redessine, et la première fiche
  // venue serait une question courte — où « B » existe aussi.
  const fiche = page.locator("details").first();
  await expect(fiche).toContainText("homéotherme", { timeout: 20_000 });
  await fiche.click();
  await fiche.getByRole("button", { name: "Jouer cette question" }).click();
  await page.waitForURL(/\/duel\/[0-9a-f-]+/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Je suis en place" }).click();

  // Les résultats arrivent trois secondes en retard, et c'est voulu. La
  // dernière question d'un duel laisse place à un écran de chargement, où le
  // compteur « Question 1/1 » n'existe plus, le temps que ces résultats
  // viennent ; le sondage de repondreFaux relisait ce compteur sans borne, et
  // un tour tombé là attendait jusqu'à l'échéance — une question « qui n'a pas
  // tourné » alors que le duel était fini. Élargir la fenêtre rend la course
  // certaine : sans la borne, ce parcours rougit à tous les coups.
  await page.route(/\/api\/duel\/[^/?]+\?resultats=1$/, async (route) => {
    await new Promise((r) => setTimeout(r, 3_000));
    await route.continue();
  });

  await repondreFaux(page);

  // Une seule question : le duel est fini, et la porte du projecteur propose
  // son raccourci — après l'écran de chargement, que repondreFaux laisse
  // derrière lui. (Si la porte change un jour : `?recap=1`, comme
  // navigation.spec.ts, au prix d'un chargement complet.)
  const versRecap = page.getByRole("button", { name: "Aller directement au récapitulatif" });
  await expect(versRecap).toBeVisible({ timeout: 45_000 });
  await versRecap.click();

  // La ligne de la question longue — « poïkilotherme (ectotherme) » n'est que
  // dans l'énoncé ; « homéotherme » seul ne prouverait rien, la bonne réponse
  // affichée sur la même ligne le contient aussi. Puis le verdict de Pierre :
  // « ✗ », et non « ✓ +N » ni « pas répondu ».
  const ligne = page.getByRole("listitem").filter({ hasText: "poïkilotherme (ectotherme)" });
  await expect(ligne).toHaveCount(1, { timeout: 20_000 });
  await expect(ligne.locator("span").filter({ hasText: /^Pierre :/ })).toHaveText("Pierre : ✗");
});
