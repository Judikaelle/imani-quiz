import { expect, test } from "@playwright/test";
import { partieContreUnBot, seConnecter } from "./parcours";

/**
 * Ce que fait le jeu quand ça se passe mal.
 *
 * Le reste des parcours vérifie qu'on peut jouer ; celui-ci vérifie qu'on
 * comprend ce qui arrive quand on ne peut plus. C'était le trou : un réseau
 * coupé figeait l'écran sans un mot, et une exception donnait la page nue de
 * Next.
 */

test("une adresse inconnue rend un écran du jeu, pas celui du cadriciel", async ({ page }) => {
  await seConnecter(page);
  await page.goto("/cette-adresse-nexiste-pas");
  await expect(page.getByText("404")).toBeVisible();
  await page.getByRole("link", { name: "Retour au menu" }).click();
  await page.waitForURL("/", { timeout: 20_000 });
});

test("la connexion perdue se voit, et la reprise se fait toute seule", async ({ page }) => {
  await seConnecter(page);
  await partieContreUnBot(page);
  await expect(page.getByRole("progressbar", { name: "Temps restant" })).toBeVisible({ timeout: 40_000 });

  // On coupe le sondage, et lui seul : la page reste montée, comme lors d'une
  // vraie coupure.
  await page.route("**/api/multi/**", (route) => route.abort());
  const bandeau = page.getByText(/Connexion perdue/);
  await expect(bandeau).toBeVisible({ timeout: 30_000 });

  // Et on rebranche : la bande disparaît sans que le joueur ait à faire quoi
  // que ce soit — c'est tout l'objet du sondage qui ralentit sans renoncer.
  await page.unroute("**/api/multi/**");
  await expect(bandeau).toHaveCount(0, { timeout: 30_000 });
});

/**
 * Le brouilleur du mode debug atteint bien une partie.
 *
 * Il remplaçait `fetch` dans l'onglet du debug, et le retirait en quittant la
 * page : une partie ouverte dans un autre onglet ne le voyait pas, et une
 * partie ouverte dans le même onglet l'avait déjà vu partir. Il ne pouvait
 * donc rien brouiller du tout.
 */
test("le brouilleur du debug suit la navigation jusqu'à la partie, et se retire", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=outils");
  await page.getByRole("button", { name: "Coupé", exact: true }).click();

  // Une vraie navigation — la page de la partie se charge de zéro. La
  // création passe (c'est une action serveur, pas un appel à /api/), mais le
  // salon, lui, attend son sondage : il ne s'affiche pas, la bande si.
  await page.goto("/multi");
  await page.waitForURL(/\/multi\/[0-9a-f-]{36}/, { timeout: 30_000 });
  await expect(page.getByText(/Réseau brouillé/)).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText(/Connexion perdue/)).toBeVisible({ timeout: 30_000 });

  // Le rétablir se fait d'où l'on est, sans retourner au debug.
  await page.getByRole("button", { name: "Rétablir le réseau" }).click();
  await expect(page.getByRole("heading", { name: "Salon" })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Connexion perdue/)).toHaveCount(0, { timeout: 30_000 });
});

test("le journal des erreurs n'est pas une adresse publique", async ({ page, request }) => {
  // Sans session, c'est une porte ouverte sur les journaux du serveur. Deux
  // gardes la ferment : le proxy renvoie vers la connexion avant d'arriver là,
  // et la route refuse elle-même — la seconde compte, le proxy pouvant changer
  // de périmètre. On ne suit pas la redirection, sinon on mesure la page de
  // connexion et non le refus.
  const anonyme = await request.post("/api/erreur", {
    data: { message: "test", ou: "parcours" },
    maxRedirects: 0,
  });
  expect(anonyme.status(), "une session est requise").not.toBe(204);

  // Les appels authentifiés partent de la page et non du contexte de requête :
  // c'est ainsi que le jeu s'en sert, cookie de session compris.
  await seConnecter(page);
  const envoyer = (corps: unknown) =>
    page.evaluate(async (c) => {
      const res = await fetch("/api/erreur", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(c),
      });
      return res.status;
    }, corps);

  expect(await envoyer({ message: "test", ou: "parcours" })).toBe(204);
  // Un corps qui n'a pas la bonne forme est refusé plutôt qu'écrit.
  expect(await envoyer({ ou: 12 })).toBe(400);
});

test("une erreur remontée se retrouve dans le mode debug", async ({ page }) => {
  // Le journal de l'hébergeur suppose d'aller le consulter — donc de savoir
  // qu'il s'est passé quelque chose. C'est tout l'objet de cette table.
  await seConnecter(page, "Pierre", "pierre");
  const marque = `parcours-${Date.now()}`;
  await page.evaluate(async (m) => {
    await fetch("/api/erreur", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: m, ou: "parcours" }),
    });
  }, marque);

  // Le journal vit sous la Surveillance depuis le 4 décembre 2026, qui
  // s'ouvre en arrivant sur le debug.
  await page.goto("/debug");
  await expect(page.getByRole("heading", { name: "Erreurs remontées" })).toBeVisible();
  await expect(page.getByText(marque)).toBeVisible({ timeout: 20_000 });

  // Et le brouilleur de réseau est à portée, dans les Outils.
  await page.goto("/debug?onglet=outils");
  await expect(page.getByRole("heading", { name: "Réseau" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Coupé" })).toBeVisible();
});

test("les réglages d'appareil ne cassent pas l'hydratation", async ({ page }) => {
  // Le cas d'école, et il était bien là : l'écran Options affichait le volume
  // en toutes lettres, lu du stockage au premier rendu. Le serveur ne voit pas
  // ce stockage — « 100 % » d'un côté, « 0 % » de l'autre — et React refusait
  // l'hydratation. C'est le journal des erreurs qui l'a remonté.
  // `pageerror` et non la console : React lève l'erreur d'hydratation, il ne
  // se contente pas de l'écrire. Un premier essai écoutait la console et
  // laissait tout passer — un garde-fou qui ne peut pas se déclencher est pire
  // que pas de garde-fou.
  const erreurs: string[] = [];
  page.on("pageerror", (e) => erreurs.push(e.message));

  // Des réglages volontairement différents des valeurs par défaut : sans cet
  // écart, le serveur et le navigateur tombent d'accord par accident et le
  // parcours ne prouve rien.
  await page.addInitScript(() => {
    localStorage.setItem("duel-music-volume-full", "0");
    localStorage.setItem("duel-fx-level", "0.2");
    localStorage.setItem("duel-fx", "off");
    localStorage.setItem("duel-hide-code", "1");
    localStorage.setItem("duel-police", "lisible");
  });

  await seConnecter(page);
  await page.goto("/options");
  // Le volume au premier rendu, sans avoir rien ouvert : c'est exactement là
  // que le défaut se produisait, et l'écart avec la valeur par défaut (100 %)
  // est ce qui rend l'épreuve concluante.
  // En exact : « 0 % » se retrouve dans « 20 % », et l'assertion tomberait
  // sur deux éléments.
  await expect(page.getByText("0 %", { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText("20 %", { exact: true })).toBeVisible();

  // Et les autres réglages sont bien ceux du stockage, dans leur rubrique.
  await page.getByRole("button", { name: "Affichage" }).click();
  await expect(page.getByRole("button", { name: /Masquer le code du salon/ })).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
  // La police très lisible : posée sur <html> par le script d'avant
  // hydratation, que le serveur ne connaît pas. Son choix vit dans la
  // rubrique Accessibilité depuis la 0.95.0.
  await page.getByRole("button", { name: "Accessibilité" }).click();
  await expect(page.getByRole("button", { name: /Atkinson Hyperlegible/ })).toHaveAttribute("aria-pressed", "true", { timeout: 20_000 });
  await expect(page.locator("html")).toHaveAttribute("data-police", "lisible");

  await page.waitForTimeout(1_000);
  expect(erreurs).toEqual([]);
});
