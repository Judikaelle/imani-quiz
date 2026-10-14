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

/**
 * La pause, et ce que dit le départ.
 *
 * « Arrêter là » menait au bilan sans refermer la séance : « Séance terminée »
 * s'affichait, les bonnes réponses des questions pas encore jouées avec, et
 * l'Entraînement la proposait pourtant « à reprendre ». Depuis le 14 octobre
 * 2026, « Pause » revient à l'Entraînement, d'où la séance se reprend.
 *
 * Et partir en pleine question disait « elle continue sans toi » — la phrase
 * des parties à plusieurs. La confirmation dit maintenant ce que devient la
 * séance.
 */
test("une séance se met en pause, et se reprend là où on l'a laissée", async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page);
  await aller(page, "/solo");
  await cran(page, "Questions", "5").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });
  const seance = new URL(page.url()).pathname;

  const active = page.locator('[data-testid="proposition"]:enabled').first();
  await expect(active).toBeVisible({ timeout: 40_000 });
  // L'en-tête n'a plus son « Arrêter » : on part par la pause ou par la barre.
  await expect(page.getByRole("button", { name: "Arrêter", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Aller au menu principal" }).click();
  await expect(page.getByText(/reprendras depuis l'Entraînement, mais la question en cours/)).toBeVisible();
  await expect(page.getByText(/continue sans toi/)).toHaveCount(0);
  await page.getByRole("button", { name: "Continuer à jouer" }).click();

  await active.click();
  await page.getByTestId("certitude").first().click();
  await expect(page.getByText(/Juste|Raté/).first()).toBeVisible({ timeout: 20_000 });

  await page.getByRole("link", { name: /Pause/ }).click();
  await page.waitForURL("/solo", { timeout: 20_000 });
  await page.getByRole("link", { name: /à reprendre/ }).first().click();
  await page.waitForURL(seance, { timeout: 20_000 });
  // La correction de la première question, et la suivante à un geste.
  await expect(page.getByText("Question 1/5")).toBeVisible({ timeout: 40_000 });
  await expect(page.getByRole("button", { name: /Question suivante/ })).toBeVisible();
});
