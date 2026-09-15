import { expect, test } from "@playwright/test";
import { cran, jouerJusquAuProjecteur, porteDuProjecteur, seConnecter } from "./parcours";

/**
 * Le choix du thème manche par manche.
 *
 * Il existait, mais rien ne disait qu'il existait : le sélecteur affiche
 * « Aléatoire par manche » et il faut deviner qu'un troisième choix se cache
 * deux crans plus loin. Ce parcours garantit que le chemin reste praticable —
 * et l'invite qui le désigne, lisible.
 */
test("le mode « Je choisis » ouvre une ligne par manche", async ({ page }) => {
  // Un compte ordinaire : le compte de démonstration ne charge aucun thème.
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel/match");

  // Le programme se choisit en crans, comme les autres réglages du jeu : les
  // deux modes sont à l'écran, et l'un ne cache plus l'autre derrière une
  // flèche — ce que le paragraphe devait dire à sa place.
  const programme = page.getByRole("radiogroup", { name: "Le programme" });
  await expect(programme).toBeVisible();

  await programme.getByRole("radio", { name: "Je choisis" }).click();
  await expect(programme.getByRole("radio", { checked: true })).toHaveText("Je choisis");

  // Une ligne par manche du format retenu, BO3 par défaut.
  await expect(page.getByText("Manche 1")).toBeVisible();
  await expect(page.getByText("Manche 3")).toBeVisible();
});

/**
 * Une salle de Playoffs qui n'arrive pas le dit.
 *
 * `BandeauHorsLigne` n'était monté que dans UNE branche sur quatre — pas au
 * chargement, pas au résumé du match, pas sur « Préparation de la manche… »,
 * qui est pourtant l'écran où l'on attend le serveur. La salle de duel avait
 * reçu ce correctif la veille ; sa jumelle, non.
 */
test("une salle de Playoffs qui n'arrive pas le dit", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel/match");
  // Contre le bot : aucun adversaire à attendre pour entrer dans la salle.
  await page.getByRole("button", { name: /Contre le bot/ }).click();
  await page.waitForURL(/\/duel\/match\/[0-9a-f-]+$/, { timeout: 60_000 });

  // On coupe le sondage du match, puis on rouvre : l'état repart de zéro et
  // ne reviendra jamais.
  await page.route("**/api/duel/match/**", (route) => route.abort("failed"));
  await page.reload();

  await expect(page.getByText(/Connexion perdue/)).toBeVisible({ timeout: 30_000 });
});

/**
 * Un BO3 joué de bout en bout — le parcours qui manquait.
 *
 * Le second mode de jeu du projet n'en avait qu'un, et il ne quittait pas le
 * formulaire de création : rien ne jouait une manche, n'enchaînait sur la
 * suivante, ne voyait le sticker de transition, le bandeau des manches ni le
 * résumé du match. Les trente-six tests de `match.ts` couvrent le serveur ;
 * l'écran, lui, porte toute la logique qui empêche le match de divulguer ses
 * propres manches, et rien ne la vérifiait en jouant.
 *
 * Contre le bot, en trois questions par manche : c'est le plus petit format
 * qui traverse quand même une transition de manche.
 */
test("un BO3 contre le bot se joue jusqu'au résultat du match", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel/match");
  await cran(page, "Questions par manche", "3").click();
  await page.getByRole("button", { name: /Contre le bot/ }).click();
  await page.waitForURL(/\/duel\/match\/[0-9a-f-]+$/, { timeout: 60_000 });

  // Le bandeau des manches : trois pastilles, et le score à zéro.
  await expect(page.getByText("Playoffs BO3")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Manche 1/)).toBeVisible();

  // Trois manches au plus : deux suffisent à décider un BO3, la troisième
  // n'est alors jamais créée.
  for (let manche = 1; manche <= 3; manche++) {
    const resultat = page.getByRole("button", { name: /Voir le résultat du match/ });
    const suivante = page.getByRole("button", { name: /Manche suivante/ });

    await page.getByRole("button", { name: "Je suis en place" }).click();
    await jouerJusquAuProjecteur(page, 3);
    await porteDuProjecteur(page).click();
    await expect(page.getByText("La bonne réponse")).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Passer au récapitulatif" }).click();

    // Le badge dit l'issue de LA manche et le score du match, là où le titre
    // au-dessus parle des points de la manche.
    await expect(page.getByText(/Manche (gagnée|perdue|nulle)/)).toBeVisible({ timeout: 30_000 });
    await expect(resultat.or(suivante).first()).toBeVisible({ timeout: 30_000 });
    if (await resultat.isVisible()) break;
    await suivante.click();
  }

  await page.getByRole("button", { name: /Voir le résultat du match/ }).click();
  // Le résumé du match : son verdict, et le compte des manches jouées.
  await expect(page.getByText(/manches jouées/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
