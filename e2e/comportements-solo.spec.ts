import { expect, test, type Browser, type Page } from "@playwright/test";
import { cran, seConnecter } from "./parcours";

/**
 * L'Entraînement face à un joueur pressé ou maladroit : marteler, recharger,
 * ouvrir deux onglets, revenir en arrière.
 *
 * Écrits pour l'audit du 1er et du 2 décembre 2026, ils ont trouvé quatre
 * défauts d'un coup : huit clics sur « Question suivante » sautaient toute la
 * séance ; un rechargement oubliait la proposition touchée ; l'écran
 * remélangeait les propositions et levait une erreur d'hydratation ; un retour
 * arrière montrait une liste de séances périmée. Chaque scénario vérifie aussi
 * qu'aucune erreur de page ni aucun écran « Ça a cassé » n'apparaît.
 *
 * Les scénarios du Multijoueur (lancer martelé, deux onglets, l'hôte qui
 * part) passaient d'emblée ; ils attendent dans .superpowers/audit/, hors de
 * la poussée — le départ de l'hôte coûte à lui seul quatre minutes.
 */

const erreursDe = new WeakMap<Page, string[]>();

function surveiller(page: Page): Page {
  const erreurs: string[] = [];
  page.on("pageerror", (e) => erreurs.push(e.message));
  erreursDe.set(page, erreurs);
  return page;
}

async function sain(page: Page, quoi: string): Promise<void> {
  await expect(page.getByText("Ça a cassé"), `${quoi} : écran d'erreur`).toHaveCount(0);
  expect(erreursDe.get(page) ?? [], `${quoi} : erreurs de page`).toEqual([]);
}

async function nouvellePage(browser: Browser, prenom?: string, identifiant?: string): Promise<Page> {
  const page = surveiller(await (await browser.newContext()).newPage());
  await seConnecter(page, prenom, identifiant);
  return page;
}

/** Le compteur du Solo, « Question 2/5 » : il n'a pas l'attribut `data-question` des parties. */
const numeroSolo = (page: Page) => page.getByText(/^Question \d+\/\d+$/).first();
const active = (page: Page) => page.locator('[data-testid="proposition"]:enabled').first();
const correction = (page: Page) => page.getByText(/Juste|Raté/).first();

async function seanceSolo(page: Page): Promise<string> {
  await page.goto("/solo");
  await cran(page, "Questions", "5").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });
  await expect(active(page)).toBeVisible({ timeout: 40_000 });
  return page.url();
}

/** Plusieurs clics sans attendre que le précédent ait fini : le geste de qui martèle. */
async function marteler(page: Page, cible: ReturnType<Page["locator"]>, fois: number): Promise<void> {
  const boite = await cible.boundingBox();
  if (!boite) throw new Error("rien à marteler");
  const x = boite.x + boite.width / 2;
  const y = boite.y + boite.height / 2;
  for (let k = 0; k < fois; k++) await page.mouse.click(x, y, { delay: 0 });
}

test.describe("Entraînement", () => {
  test("marteler une proposition, la certitude puis « Question suivante » n'avance que d'une question", async ({ browser }) => {
    test.setTimeout(150_000);
    const page = await nouvellePage(browser);
    await seanceSolo(page);
    await expect(numeroSolo(page)).toHaveText("Question 1/5");

    await marteler(page, active(page), 8);
    const certitude = page.getByTestId("certitude").first();
    await expect(certitude).toBeEnabled({ timeout: 20_000 });
    await marteler(page, certitude, 8);
    await expect(correction(page)).toBeVisible({ timeout: 20_000 });

    const suivante = page.getByRole("button", { name: /Question suivante/ });
    await expect(suivante).toBeVisible();
    await marteler(page, suivante, 8);
    await expect(active(page)).toBeVisible({ timeout: 40_000 });
    await expect(numeroSolo(page)).toHaveText("Question 2/5");
    await page.waitForTimeout(2_000);
    await expect(numeroSolo(page), "une rafale de « suivante » a sauté des questions").toHaveText("Question 2/5");
    await sain(page, "martèlement");
  });

  test("recharger pendant la question garde le choix fait, et après la certitude garde la correction", async ({ browser }) => {
    test.setTimeout(150_000);
    const page = await nouvellePage(browser);
    await seanceSolo(page);
    await active(page).click();
    await page.reload();
    await expect(page.locator('[data-testid="proposition"]').first()).toBeVisible({ timeout: 40_000 });
    await expect(numeroSolo(page)).toHaveText("Question 1/5");
    const certitude = page.getByTestId("certitude").first();
    await expect(certitude, "le choix fait avant de recharger est perdu : la certitude reste désactivée").toBeEnabled({ timeout: 20_000 });
    await certitude.click();
    await expect(correction(page)).toBeVisible({ timeout: 20_000 });
    await page.reload();
    await expect(correction(page), "la correction disparaît au rechargement").toBeVisible({ timeout: 40_000 });
    await sain(page, "rechargement");
  });

  test("deux onglets sur la même séance restent d'accord", async ({ browser }) => {
    test.setTimeout(150_000);
    const a = await nouvellePage(browser);
    const url = await seanceSolo(a);
    const b = surveiller(await a.context().newPage());
    await b.goto(url);
    await expect(active(b)).toBeVisible({ timeout: 40_000 });

    // A répond et passe ; B, resté sur la question 1, clique encore dessus.
    await active(a).click();
    await a.getByTestId("certitude").first().click();
    await expect(correction(a)).toBeVisible({ timeout: 20_000 });
    await a.getByRole("button", { name: /Question suivante/ }).click();
    await expect(numeroSolo(a)).toHaveText("Question 2/5", { timeout: 40_000 });

    await active(b).click().catch(() => {});
    await b.getByTestId("certitude").first().click({ timeout: 5_000 }).catch(() => {});
    await b.reload();
    await expect(numeroSolo(b), "l'onglet en retard n'a pas rejoint la séance").toHaveText("Question 2/5", { timeout: 40_000 });
    await sain(a, "onglet A");
    await sain(b, "onglet B");
  });

  test("Échap martelé pendant une question laisse un état cohérent", async ({ browser }) => {
    test.setTimeout(120_000);
    const page = await nouvellePage(browser);
    await seanceSolo(page);
    for (let k = 0; k < 9; k++) await page.keyboard.press("Escape");
    await page.waitForTimeout(1_500);
    // Neuf pressions : la pause doit être ouverte, une seule fois.
    await expect(page.getByRole("dialog", { name: "Pause" })).toHaveCount(1);
    const continuer = page.getByRole("button", { name: "Reprendre" });
    if (await continuer.isVisible()) await continuer.click();
    await expect(active(page), "la question n'est plus jouable après la rafale d'Échap").toBeVisible({ timeout: 20_000 });
    await active(page).click();
    await page.getByTestId("certitude").first().click();
    await expect(correction(page)).toBeVisible({ timeout: 20_000 });
    await sain(page, "Échap");
  });

  test("revenir en arrière depuis le bilan ne rouvre pas la séance", async ({ browser }) => {
    test.setTimeout(240_000);
    const page = await nouvellePage(browser);
    const url = await seanceSolo(page);
    const bilan = page.getByRole("heading", { name: "Séance terminée" });
    for (let i = 0; i < 8; i++) {
      await expect(active(page).or(bilan).first()).toBeVisible({ timeout: 40_000 });
      if (await bilan.isVisible()) break;
      await active(page).click();
      await page.getByTestId("certitude").first().click();
      await expect(correction(page)).toBeVisible({ timeout: 20_000 });
      await page.getByRole("button", { name: /Question suivante|Voir le bilan/ }).click();
    }
    await page.waitForURL(/\/recap$/, { timeout: 30_000 });
    await page.goBack();
    await page.waitForTimeout(3_000);
    await expect(page.locator('[data-testid="proposition"]:enabled'), "la séance finie se rejoue après un retour").toHaveCount(0);
    // Revenu sur la configuration (la séance remplace son adresse) : elle doit
    // connaître la séance qu'on vient de finir.
    if (!page.url().startsWith(url)) {
      await expect(page.getByText(/Rien encore\. La première séance/), "la liste des séances est périmée après un retour").toHaveCount(0);
    }
    await sain(page, "retour arrière");
  });

  test("marteler « Commencer » n'ouvre qu'une séance", async ({ browser }) => {
    test.setTimeout(120_000);
    const page = await nouvellePage(browser);
    await page.goto("/solo");
    await cran(page, "Questions", "5").click();
    const urls: string[] = [];
    page.on("framenavigated", (f) => {
      if (f === page.mainFrame() && /\/solo\/[0-9a-f-]+$/.test(f.url())) urls.push(f.url());
    });
    await marteler(page, page.getByRole("button", { name: "Commencer" }), 6);
    await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });
    await page.waitForTimeout(4_000);
    expect(new Set(urls).size, `séances ouvertes : ${[...new Set(urls)].join(", ")}`).toBe(1);
    await sain(page, "Commencer martelé");
  });
});
