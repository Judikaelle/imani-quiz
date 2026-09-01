import { expect, test } from "@playwright/test";
import { duelContreLeBot, seConnecter } from "./parcours";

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
  await duelContreLeBot(page);
  await page.getByRole("button", { name: "Je suis en place" }).click();
  await expect(page.getByRole("progressbar", { name: "Temps restant" })).toBeVisible({ timeout: 40_000 });

  // On coupe le sondage, et lui seul : la page reste montée, comme lors d'une
  // vraie coupure.
  await page.route("**/api/duel/**", (route) => route.abort());
  const bandeau = page.getByText(/Connexion perdue/);
  await expect(bandeau).toBeVisible({ timeout: 30_000 });

  // Et on rebranche : la bande disparaît sans que le joueur ait à faire quoi
  // que ce soit — c'est tout l'objet du sondage qui ralentit sans renoncer.
  await page.unroute("**/api/duel/**");
  await expect(bandeau).toHaveCount(0, { timeout: 30_000 });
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
