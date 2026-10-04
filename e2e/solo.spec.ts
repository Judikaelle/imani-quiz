import { expect, test } from "@playwright/test";
import { aller, cran, seConnecter } from "./parcours";

/**
 * L'entraînement, du menu au bilan.
 *
 * Le mode existe pour réviser : ce qui compte n'est pas de marquer des points
 * mais de voir la correction, tout de suite, avec l'astuce. C'est ce que ce
 * parcours vérifie — et qu'une séance se termine vraiment.
 */
test("une séance se joue, se corrige et se conclut", async ({ page }) => {
  test.setTimeout(120_000);
  // Le compte de démonstration, et non « pierre » : il naît à chaque
  // connexion, donc ce qu'il retient à la fin ne vient que de cette séance.
  // Sous « pierre », le compte de la dernière assertion était rempli par les
  // duels des autres parcours et des poussées d'avant : le parcours restait
  // vert même si l'Entraînement n'écrivait plus rien.
  await seConnecter(page);

  await page.goto("/");
  await page.getByRole("link", { name: /Jouer/ }).click();
  await page.waitForURL("/jouer", { timeout: 20_000 });
  await page.getByRole("link", { name: /Entraînement/ }).click();
  await page.waitForURL("/solo", { timeout: 20_000 });

  // Le plus petit format proposé, pour que le parcours reste court.
  await cran(page, "Questions", "5").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });

  // La question s'écrit d'abord, seule : les propositions n'arrivent qu'avec
  // le chrono, comme en duel.
  await expect(page.getByText(/Lecture de la question/)).toBeVisible({ timeout: 30_000 });

  // Une proposition encore désactivée reste affichée pendant la correction :
  // ne viser que les propositions actives évite de confondre les deux écrans.
  const active = page.locator('[data-testid="proposition"]:enabled').first();
  await expect(active).toBeVisible({ timeout: 40_000 });
  await active.click();

  // La correction n'arrive pas avant l'engagement : c'est la règle qui empêche
  // de lire la réponse sans avoir annoncé sa certitude.
  await expect(page.getByText(/Juste|Raté/)).toHaveCount(0);

  await page.getByTestId("certitude").first().click();
  await expect(page.getByText(/Juste|Raté/).first()).toBeVisible({ timeout: 20_000 });

  // On enchaîne jusqu'au bilan. L'un ou l'autre à chaque tour : une
  // proposition s'il reste une question, le bilan sinon — attendre la
  // proposition seule bloquerait sur la dernière.
  const bilan = page.getByRole("heading", { name: "Séance terminée" });
  for (let i = 0; i < 8; i++) {
    await page.getByRole("button", { name: /Question suivante|Voir le bilan/ }).click();
    await expect(active.or(bilan).first()).toBeVisible({ timeout: 40_000 });
    if (await bilan.isVisible()) break;
    await active.click();
    await page.getByTestId("certitude").first().click();
    await expect(page.getByText(/Juste|Raté/).first()).toBeVisible({ timeout: 20_000 });
  }

  await page.waitForURL(/\/solo\/[0-9a-f-]+\/recap$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Séance terminée" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Question par question" })).toBeVisible();

  /*
   * Et la séance compte dans ce qu'on retient.
   *
   * Le bloc dit ce qui tient d'une rencontre à l'autre. Sa règle se teste
   * ailleurs, sur des rencontres écrites à la main ; ce qui ne se teste que
   * d'ici est le BRANCHEMENT — qu'il lise les vraies réponses de la vraie
   * base, et non un compte resté à zéro. Les cinq questions qu'on vient de
   * jouer doivent s'y retrouver — et elles seules : le compte est neuf.
   */
  await aller(page, "/solo");
  const resume = page.getByText(/Sur \d+ questions? rencontrées?/);
  await expect(resume).toBeVisible({ timeout: 20_000 });
  const vues = Number(/Sur (\d+)/.exec((await resume.textContent()) ?? "")?.[1]);
  expect(vues).toBe(5);
});

test("une séance n'est lisible que par qui la joue", async ({ page, browser }) => {
  // Une adresse de séance se devine mal, mais se partage : la garde est sur le
  // compte, et une séance d'un autre est introuvable plutôt qu'interdite.
  await seConnecter(page, "Pierre", "pierre");
  await aller(page, "/solo");
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });
  const adresse = page.url();

  const autre = await browser.newContext();
  const b = await autre.newPage();
  await seConnecter(b, "Tony", "tony");
  await b.goto(adresse);
  await expect(b.getByText("404")).toBeVisible({ timeout: 20_000 });
  await autre.close();
});
