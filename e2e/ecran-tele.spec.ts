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

/** Une capture pour le compte rendu, rangée avec les traces du parcours. */
const capture = (page: Page, nom: string) => page.screenshot({ path: test.info().outputPath(`${nom}.png`) });

test("une télé, deux téléphones arrivés par le QR code, la télécommande, et « Rejouer » qui garde la table", async ({ browser }) => {
  test.setTimeout(360_000);
  const tele = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  await seConnecter(tele, "Pierre", "pierre");
  await ouvrirUnSalon(tele);
  await cran(tele, "Questions", "5").click();
  await cran(tele, "Temps par question", "10 s").click();
  // Le mode télé s'annonce au-dessus de la table, plus en cran caché parmi les réglages.
  await capture(tele, "0-tele-invitation");
  await tele.locator("[data-passer-en-mode-tele]").click();

  // Le QR code paraît, avec son tuto, et l'hôte a quitté la table.
  const qr = tele.locator("[data-qr-de-la-table]");
  await expect(qr.locator("svg")).toBeVisible({ timeout: 20_000 });
  await expect(tele.locator("[data-tuto-de-la-tele] li")).toHaveCount(4);
  await expect(tele.getByText("0/8 joueurs")).toBeVisible({ timeout: 20_000 });
  const lien = (await tele.locator("[data-lien-d-invitation]").getAttribute("data-lien-d-invitation")) ?? "";
  expect(lien).toMatch(/\/rejoindre\/[A-Z0-9]{5}$/);

  // Le QR code en grand, pour qui scanne du fond de la pièce : il prend
  // l'essentiel de la hauteur de l'écran, et Échap le referme.
  // Un clic sur le QR code lui-même suffit ; son bouton fait de même.
  // Rien n'est posé par-dessus le petit code : une loupe en cachait un coin.
  await expect(tele.locator("[data-qr-cliquable] > *")).toHaveCount(1);
  await tele.locator("[data-qr-cliquable]").click();
  const grand = tele.locator("[data-qr-plein-ecran] [role=img]");
  await expect(grand.locator("svg")).toBeVisible();
  const boite = await grand.boundingBox();
  expect(boite?.height ?? 0).toBeGreaterThan(900 * 0.6);
  await capture(tele, "0-tele-qr-en-grand");
  await tele.keyboard.press("Escape");
  await expect(tele.locator("[data-qr-plein-ecran]")).toHaveCount(0);
  await tele.locator("[data-qr-en-grand]").click();
  await tele.getByRole("button", { name: "Fermer", exact: true }).click();
  await expect(tele.locator("[data-qr-plein-ecran]")).toHaveCount(0);

  const [lea, ines] = await Promise.all([telephone(browser), telephone(browser)]);
  // Léa garde ses effets sonores (volume à zéro) : on compte les sons que
  // son téléphone lance vraiment quand elle joue.
  await lea.addInitScript(() => {
    localStorage.setItem("duel-fx", "on");
    const w = window as unknown as { __sons: number };
    w.__sons = 0;
    const lancer = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (this: AudioBufferSourceNode, ...args: Parameters<typeof lancer>) {
      w.__sons += 1;
      return lancer.apply(this, args);
    };
  });
  await scanner(lea, lien, "Léa");
  await scanner(ines, lien, "Inès");
  await expect(tele.getByText("2/8 joueurs")).toBeVisible({ timeout: 20_000 });

  // La première personne arrivée tient la télécommande ; la télé le dit.
  await expect(tele.locator("[data-chef-de-table]")).toContainText("Léa", { timeout: 20_000 });
  await expect(lea.locator("[data-telecommande]")).toBeVisible({ timeout: 20_000 });
  await expect(ines.locator("[data-telecommande]")).toHaveCount(0);
  await expect(ines.getByText("Léa lance la partie depuis son téléphone.")).toBeVisible();
  await capture(tele, "1-tele-salon");
  await capture(lea, "2-telephone-telecommande");

  // Elle lance depuis son téléphone : personne ne se lève.
  await lea.locator("[data-lancer-depuis-le-telephone]").click();

  // La télé montre la question et la table, sans rien de cliquable.
  await expect(tele.locator("[data-joueur-tele]")).toHaveCount(2, { timeout: 40_000 });
  await expect(tele.getByTestId("proposition").first()).toBeVisible({ timeout: 40_000 });
  await expect(tele.getByTestId("proposition").first()).toBeDisabled();
  await expect(tele.getByTestId("certitude")).toHaveCount(0);

  // Les propositions sont dans le même ordre sur la télé et sur les téléphones.
  await expect(lea.getByTestId("proposition").first()).toBeEnabled({ timeout: 40_000 });
  expect(await lea.getByTestId("proposition").allTextContents()).toEqual(await tele.getByTestId("proposition").allTextContents());
  await capture(tele, "3-tele-question");
  await capture(lea, "4-telephone-question");

  // Les deux téléphones jouent les cinq questions.
  const projecteurSurLeTelephone = lea.getByText("Regarde la télé 📺");
  for (let i = 0; i < 8; i++) {
    const question = lea.getByTestId("proposition").first();
    await expect(question.or(projecteurSurLeTelephone).first()).toBeVisible({ timeout: 45_000 });
    if (await projecteurSurLeTelephone.isVisible()) break;
    const avant = await tele.locator("[data-question]").first().getAttribute("data-question");
    if (i === 0) await lea.evaluate(() => ((window as unknown as { __sons: number }).__sons = 0));
    // Inès signale la première question : la raison se demandera à la fin.
    if (i === 0) await ines.locator("[data-signaler]").first().click();
    await Promise.all([repondreSansAttendre(lea), repondreSansAttendre(ines)]);
    // Le téléphone répond au geste : un son pour la proposition, un pour la
    // confiance — il était muet en entier.
    if (i === 0) await expect.poll(() => lea.evaluate(() => (window as unknown as { __sons: number }).__sons)).toBeGreaterThanOrEqual(2);
    await expect
      .poll(async () => (await projecteurSurLeTelephone.isVisible()) || (await tele.locator("[data-question]").first().getAttribute("data-question").catch(() => null)) !== avant, {
        timeout: 45_000,
      })
      .toBe(true);
  }

  // Le projecteur passe sur la télé ; les téléphones disent de la regarder.
  await expect(projecteurSurLeTelephone).toBeVisible({ timeout: 45_000 });
  await expect(tele.locator("[data-reveal-multi]")).toBeVisible({ timeout: 45_000 });

  // Une réaction partie d'un téléphone s'affiche sur la télé.
  await ines.locator("[data-pave-d-emotes]").getByRole("button", { name: "Mort de rire" }).click();
  await expect(tele.locator("[data-emote-a-la-tele]")).toContainText("😂", { timeout: 10_000 });
  await capture(tele, "5-tele-projecteur-reaction");

  // La télécommande passe à la question suivante. Le téléphone ne dit rien
  // du verdict pendant le projecteur — ni juste, ni raté, ni points : la
  // télé ne l'a peut-être pas encore montré.
  await lea.locator("[data-avancer-depuis-le-telephone]").click();
  await lea.waitForTimeout(4_000);
  await expect(projecteurSurLeTelephone).toBeVisible();
  await expect(lea.getByText(/Juste !|Raté|Pas de réponse/)).toHaveCount(0);
  await expect(lea.getByText(/^[+−-]\d+$/)).toHaveCount(0);
  await capture(lea, "6-telephone-projecteur");

  // Jusqu'à la fin, toujours depuis le téléphone. Le classement entier est
  // sur la télé ; chaque téléphone ne dit que comment ça s'est fini pour lui.
  const finLea = lea.locator("[data-fin-au-telephone]");
  await expect
    .poll(
      async () => {
        const bouton = lea.locator("[data-avancer-depuis-le-telephone]");
        if (await bouton.isVisible().catch(() => false)) await bouton.click().catch(() => {});
        return finLea.count();
      },
      { timeout: 120_000, intervals: [1_500] },
    )
    .toBe(1);
  await expect(ines.locator("[data-fin-au-telephone]")).toHaveCount(1, { timeout: 30_000 });
  await expect(tele.locator("[data-classement]")).toHaveCount(2, { timeout: 30_000 });
  await expect(lea.locator("[data-classement]")).toHaveCount(0);
  const issues = [await finLea.getAttribute("data-fin-au-telephone"), await ines.locator("[data-fin-au-telephone]").getAttribute("data-fin-au-telephone")].sort();
  // À deux : une victoire et une dernière place, ou une victoire partagée.
  expect([["derniere", "victoire"], ["victoire-partagee", "victoire-partagee"]]).toContainEqual(issues);
  await capture(lea, "7-telephone-fin");
  await capture(ines, "7-telephone-fin-ines");

  // La fin au téléphone demande la raison du signalement, comme tout écran de
  // fin — à qui a signalé, et à personne d'autre.
  await expect(ines.locator("[data-ouvrir-signalements]")).toHaveCount(1, { timeout: 15_000 });
  await expect(lea.locator("[data-ouvrir-signalements]")).toHaveCount(0);

  // « Rejouer », depuis la télécommande : tout le monde passe au salon
  // suivant, déjà assis, sans rescanner.
  await expect(ines.locator("[data-rejouer-a-la-tele]")).toHaveCount(0);
  const avant = tele.url();
  await lea.locator("[data-rejouer-a-la-tele]").click();
  await expect.poll(() => tele.url(), { timeout: 30_000 }).not.toBe(avant);
  await expect(tele.getByText("2/8 joueurs")).toBeVisible({ timeout: 30_000 });
  await expect(lea.locator("[data-telecommande]")).toBeVisible({ timeout: 30_000 });
  await expect(ines.getByText("Tu es à la table !")).toBeVisible({ timeout: 30_000 });
  expect(lea.url()).toBe(tele.url());
  expect(ines.url()).toBe(tele.url());
});

test("la télé ne s'endort pas, un téléphone parti se fait sortir en pleine partie, et il l'apprend", async ({ browser }) => {
  test.setTimeout(240_000);
  const tele = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  // Le verrou d'écran, compté : personne ne touche la télé, elle doit le tenir elle-même.
  await tele.addInitScript(() => {
    const w = window as unknown as { __verrous: number };
    w.__verrous = 0;
    Object.defineProperty(navigator, "wakeLock", {
      configurable: true,
      value: {
        request: async () => {
          w.__verrous += 1;
          return { release: async () => void (w.__verrous -= 1) };
        },
      },
    });
  });
  await seConnecter(tele, "Pierre", "pierre");
  await ouvrirUnSalon(tele);
  await cran(tele, "Questions", "5").click();
  await cran(tele, "Temps par question", "10 s").click();
  await cran(tele, "Bots", "1").click();
  await tele.locator("[data-passer-en-mode-tele]").click();
  const lien = (await tele.locator("[data-lien-d-invitation]").getAttribute("data-lien-d-invitation")) ?? "";
  await expect.poll(() => tele.evaluate(() => (window as unknown as { __verrous: number }).__verrous)).toBe(1);

  const [lea, ines] = await Promise.all([telephone(browser), telephone(browser)]);
  await scanner(lea, lien, "Léa");
  await scanner(ines, lien, "Inès");

  // Sortie du salon : le téléphone le dit — pas « Connexion perdue » —, et revient d'un geste.
  await tele.getByRole("button", { name: "Retirer Inès" }).click();
  const sorti = ines.locator("[data-sorti-de-la-table]");
  await expect(sorti).toBeVisible({ timeout: 20_000 });
  await expect(ines.getByText(/Connexion perdue/)).toHaveCount(0);
  await capture(ines, "8-telephone-sorti-du-salon");
  await sorti.getByRole("link", { name: "Revenir à la table" }).click();
  await expect(ines.getByText("Tu es à la table !")).toBeVisible({ timeout: 30_000 });

  // En partie : Léa répond, le téléphone d'Inès ne répond plus.
  await lea.locator("[data-lancer-depuis-le-telephone]").click();
  await repondreSansAttendre(lea);
  const question = tele.locator("[data-question]").first();
  const premiere = await question.getAttribute("data-question");
  // Rien ne le propose tant que le chrono court : on ne sort pas qui réfléchit.
  await expect(lea.locator("[data-faire-sortir]")).toHaveCount(0);
  await lea.locator("[data-faire-sortir]").getByRole("button", { name: /Inès/ }).click({ timeout: 30_000 });
  await capture(lea, "9-telecommande-faire-sortir");
  await lea.locator("[data-confirmer-la-sortie]").click();
  // La question tourne aussitôt, sans attendre les 45 s de grâce.
  await expect.poll(() => question.getAttribute("data-question"), { timeout: 15_000 }).not.toBe(premiere);

  await expect(sorti).toBeVisible({ timeout: 20_000 });
  await capture(ines, "10-telephone-sorti-de-la-partie");
  await sorti.getByRole("link", { name: "Attendre la suivante" }).click();
  await expect(ines.getByRole("heading", { name: "Partie en cours" })).toBeVisible({ timeout: 20_000 });

  // La télé peut le faire aussi, si c'est la télécommande qui s'est éteinte : elle prévient que la partie s'arrête.
  await tele.locator("[data-sortir-de-la-tele]").first().click();
  await capture(tele, "11-tele-faire-sortir");
  await expect(tele.getByText("la partie s'arrêtera", { exact: false })).toBeVisible();
});
