import { expect, type Page, test } from "@playwright/test";
import { cran, ouvrirUnSalon, repondreSansAttendre, seConnecter } from "./parcours";

/**
 * L'écran télé, du salon au classement (lib/multi/ecran-tele.ts).
 *
 * La télé ne joue pas : elle montre le QR code, la question, le projecteur.
 * Deux téléphones arrivent par le lien du QR code SANS AVOIR DE SESSION — ils
 * passent par l'entrée sans compte, et c'est ce chemin-là que prend un vrai
 * téléphone scanné dans un salon.
 */

/** Un téléphone tout neuf : pas de session, le son coupé, pas de manette. */
async function telephone(browser: import("@playwright/test").Browser): Promise<Page> {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    try {
      localStorage.setItem("duel-master-volume", "0");
      localStorage.setItem("duel-music-volume-full", "0");
      localStorage.setItem("duel-fx", "off");
      localStorage.setItem("duel-tuto-points-vu", "1");
    } catch {
      /* stockage refusé */
    }
    Object.defineProperty(navigator, "getGamepads", { value: () => [], configurable: true });
  });
  return page;
}

/** Scanner le QR code : ouvrir le lien, donner un pseudo, s'asseoir. */
async function scanner(page: Page, lien: string, pseudo: string) {
  await page.goto(lien);
  await page.getByLabel("Ton pseudo", { exact: true }).fill(pseudo);
  await page.getByRole("button", { name: /Jouer/ }).click();
  await expect(page.getByText("Tu es à la table !")).toBeVisible({ timeout: 30_000 });
}

test("une télé, deux téléphones arrivés par le QR code, et une partie jouée jusqu'au classement", async ({ browser }) => {
  test.setTimeout(300_000);
  const tele = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  await seConnecter(tele, "Pierre", "pierre");
  await ouvrirUnSalon(tele);
  await cran(tele, "Questions", "5").click();
  await cran(tele, "Temps par question", "10 s").click();
  await cran(tele, "Où l'on joue", "Télé 📺").click();

  // Le QR code paraît, et l'hôte a quitté la table.
  const qr = tele.locator("[data-qr-de-la-table]");
  await expect(qr.locator("svg")).toBeVisible({ timeout: 20_000 });
  await expect(tele.getByText("0/8 joueurs")).toBeVisible({ timeout: 20_000 });
  const lien = (await tele.locator("[data-lien-d-invitation]").getAttribute("data-lien-d-invitation")) ?? "";
  expect(lien).toMatch(/\/rejoindre\/[A-Z0-9]{5}$/);

  const [lea, ines] = await Promise.all([telephone(browser), telephone(browser)]);
  await scanner(lea, lien, "Léa");
  await scanner(ines, lien, "Inès");
  await expect(tele.getByText("2/8 joueurs")).toBeVisible({ timeout: 20_000 });

  // Les téléphones n'ont rien à lancer : c'est la télé.
  await expect(lea.getByRole("button", { name: "Lancer la partie" })).toHaveCount(0);
  await tele.getByRole("button", { name: "Lancer la partie" }).click();

  // La télé montre la question et la table, sans rien de cliquable.
  await expect(tele.locator("[data-joueur-tele]")).toHaveCount(2, { timeout: 40_000 });
  await expect(tele.getByTestId("proposition").first()).toBeVisible({ timeout: 40_000 });
  await expect(tele.getByTestId("proposition").first()).toBeDisabled();
  await expect(tele.getByTestId("certitude")).toHaveCount(0);

  // Les propositions sont dans le même ordre sur la télé et sur les téléphones.
  await expect(lea.getByTestId("proposition").first()).toBeEnabled({ timeout: 40_000 });
  expect(await lea.getByTestId("proposition").allTextContents()).toEqual(await tele.getByTestId("proposition").allTextContents());

  // Les deux téléphones jouent les cinq questions.
  const projecteurSurLeTelephone = lea.getByText("Regarde la télé 📺");
  for (let i = 0; i < 8; i++) {
    const question = lea.getByTestId("proposition").first();
    await expect(question.or(projecteurSurLeTelephone).first()).toBeVisible({ timeout: 45_000 });
    if (await projecteurSurLeTelephone.isVisible()) break;
    const avant = await tele.locator("[data-question]").first().getAttribute("data-question");
    await Promise.all([repondreSansAttendre(lea), repondreSansAttendre(ines)]);
    await expect
      .poll(async () => (await projecteurSurLeTelephone.isVisible()) || (await tele.locator("[data-question]").first().getAttribute("data-question").catch(() => null)) !== avant, {
        timeout: 45_000,
      })
      .toBe(true);
  }

  // Le projecteur passe sur la télé ; les téléphones disent de la regarder.
  await expect(projecteurSurLeTelephone).toBeVisible({ timeout: 45_000 });
  await expect(tele.locator("[data-reveal-multi]")).toBeVisible({ timeout: 45_000 });

  // La télé mène le projecteur jusqu'au bout ; le classement arrive partout.
  const suivante = tele.getByRole("button", { name: "Question suivante" });
  const classementLea = lea.locator("[data-classement]");
  await expect
    .poll(
      async () => {
        if (await suivante.isVisible().catch(() => false)) await suivante.click().catch(() => {});
        return classementLea.count();
      },
      { timeout: 180_000, intervals: [1_000] },
    )
    .toBe(2);
  await expect(ines.locator("[data-classement]")).toHaveCount(2, { timeout: 30_000 });
});
