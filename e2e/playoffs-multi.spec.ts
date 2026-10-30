import { expect, test } from "@playwright/test";
import { cran, rejoindreAuCode, repondreSansAttendre, seConnecter } from "./parcours";

/**
 * Un BO3 à plusieurs, du salon au résumé du match — et l'abandon qui exclut
 * des manches suivantes, la règle que ce mode ajoute au-dessus du duel.
 *
 * Trois questions par manche : le plus petit format qui traverse quand même
 * une transition de manche, même raison que le parcours équivalent du duel.
 */
test("un BO3 à trois — deux joueurs et un bot — du salon au résumé, et l'abandon exclut des manches suivantes", async ({ browser }) => {
  test.setTimeout(300_000);
  const [hoteCtx, inviteCtx] = await Promise.all([browser.newContext(), browser.newContext()]);
  const [hote, invite] = await Promise.all([hoteCtx.newPage(), inviteCtx.newPage()]);

  await seConnecter(hote, "Pierre", "pierre");
  await seConnecter(invite, "Tony", "tony");

  await hote.goto("/multi/match");
  await cran(hote, "Questions par manche", "3").click();
  await cran(hote, "Bots à la table", "1").click();
  await hote.getByRole("button", { name: "Lancer les Playoffs" }).click();

  // Des bots à table, mais toujours en salon — comme la partie rapide.
  await expect(hote.getByRole("heading", { name: "Salon des Playoffs" })).toBeVisible({ timeout: 30_000 });
  await expect(hote.getByText("2/8 joueurs")).toBeVisible();

  const code = (await hote.locator(".duel-wobble").textContent())?.trim() ?? "";
  await invite.goto("/multi/match");
  await rejoindreAuCode(invite, "Code des Playoffs", code);
  await expect(invite.getByRole("heading", { name: "Salon des Playoffs" })).toBeVisible({ timeout: 30_000 });
  await expect(hote.getByText("3/8 joueurs")).toBeVisible({ timeout: 20_000 });

  await hote.getByRole("button", { name: "Lancer les Playoffs" }).click();

  // La manche 1 : le bandeau des Playoffs, et son sticker de transition — qui
  // rend sa carte trois fois (voir stinger.tsx), d'où le premier().
  await expect(hote.getByText("Playoffs BO3")).toBeVisible({ timeout: 30_000 });
  await expect(hote.getByText(/Manche 1/).first()).toBeVisible();

  // Tony quitte tout de suite — avant même de répondre. Le match continue
  // (hôte + bot, deux actifs), et c'est la manche 2 qui doit montrer son
  // absence. On attend d'abord que SON écran ait quitté le salon pour la
  // manche, puis il part par le bouton d'accueil et sa confirmation : il n'y
  // a plus de « Quitter » dans l'en-tête de la question depuis le
  // 10 octobre 2026.
  await expect(invite.getByText("Playoffs BO3")).toBeVisible({ timeout: 30_000 });
  await expect(invite.getByTestId("proposition").first()).toBeVisible({ timeout: 30_000 });
  const salleDeTony = invite.url();
  await invite.getByRole("button", { name: "Aller au menu principal" }).click();
  await expect(invite.getByText("Quitter la partie ?")).toBeVisible();
  await invite.getByRole("button", { name: "Quitter", exact: true }).click();
  await expect(invite).toHaveURL(/\/$/, { timeout: 20_000 });
  await invite.goto(salleDeTony);
  await expect(invite.getByText("Tu as quitté cette partie.")).toBeVisible({ timeout: 20_000 });
  // Et « Nouvelle partie » ramène aux Playoffs, pas à la partie rapide.
  await expect(invite.getByRole("link", { name: "Nouvelle partie" })).toHaveAttribute("href", "/multi/match");

  // Trois manches au plus : deux suffisent à décider un BO3, la troisième
  // n'est alors jamais créée. Trois questions par manche : Tony parti, il
  // n'y a plus que l'hôte et le bot à faire tourner chaque question.
  for (let manche = 1; manche <= 3; manche++) {
    for (let q = 1; q <= 3; q++) {
      await repondreSansAttendre(hote);
      // Attendre que la question tourne avant de répondre à la suivante.
      // Sans ça, les appels suivants visaient encore la question déjà
      // engagée : l'hôte ne répondait jamais aux deux dernières, qui se
      // fermaient chacune au bout du chrono et de sa grâce — une minute
      // pièce, et le parcours dépassait son temps une fois sur deux.
      if (q < 3) await expect(hote.getByText(`Question ${q + 1}/3`).first()).toBeVisible({ timeout: 30_000 });
    }
    // Le projecteur de la manche se saute : ce n'est pas lui qu'on vérifie ici.
    await hote.getByRole("button", { name: "Passer au classement" }).click();

    const resultat = hote.getByRole("button", { name: /Voir le résultat du match/ });
    const suivante = hote.getByRole("button", { name: /Manche suivante/ });
    await expect(resultat.or(suivante)).toBeVisible({ timeout: 30_000 });

    // Entre deux manches, le match continue : partir par le menu demande
    // toujours confirmation — la manche finie ne dit pas que le match l'est.
    if (await suivante.isVisible()) {
      await hote.getByRole("button", { name: "Aller au menu principal" }).click();
      await expect(hote.getByText("Quitter la partie ?")).toBeVisible();
      await hote.getByRole("button", { name: "Continuer à jouer" }).click();
    }

    // Depuis la manche 2, Tony n'est plus du roster.
    if (manche >= 2) expect(await hote.locator('[data-joueur="tony"]').count()).toBe(0);

    if (await resultat.isVisible()) break;
    await suivante.click();
  }

  await hote.getByRole("button", { name: /Voir le résultat du match/ }).click();
  await expect(hote.getByText(/manches? jouées?/)).toBeVisible({ timeout: 30_000 });
  // Les trois joueurs du départ figurent au résumé, Tony marqué comme parti.
  await expect(hote.locator("[data-classement-match]")).toHaveCount(3);
  await expect(hote.getByText("(a quitté)")).toBeVisible();

  await Promise.all([hoteCtx.close(), inviteCtx.close()]);
});

/**
 * Un code se rejoint depuis n'importe quel écran, et le lien d'invitation y
 * mène tout seul.
 *
 * Le code n'était cherché que dans la table de l'écran qui le recevait : celui
 * d'un match de Playoffs, tapé depuis la Battle Royale, répondait
 * « introuvable » — Pierre, le 30 octobre 2026. Le lien d'invitation est né le
 * même jour : la carte du code le copie, et /rejoindre/<code> assied à la table.
 */
test("un code de Playoffs se rejoint depuis la royale, et par son lien d'invitation", async ({ browser }) => {
  test.setTimeout(120_000);
  const contextes = await Promise.all([browser.newContext(), browser.newContext(), browser.newContext()]);
  const [hote, parLaRoyale, parLeLien] = await Promise.all(contextes.map((ctx) => ctx.newPage()));
  await seConnecter(hote, "Pierre", "pierre");
  await seConnecter(parLaRoyale, "Tony", "tony");
  await seConnecter(parLeLien);

  await hote.goto("/multi/match");
  await hote.getByRole("button", { name: "Lancer les Playoffs" }).click();
  await expect(hote.getByRole("heading", { name: "Salon des Playoffs" })).toBeVisible({ timeout: 30_000 });
  const code = (await hote.locator(".duel-wobble").textContent())?.trim() ?? "";
  const salon = hote.url();

  await parLaRoyale.goto("/royale");
  await rejoindreAuCode(parLaRoyale, "Code de la royale", code);
  await expect(parLaRoyale.getByRole("heading", { name: "Salon des Playoffs" })).toBeVisible({ timeout: 30_000 });
  expect(parLaRoyale.url()).toBe(salon);

  await parLeLien.goto(`/rejoindre/${code}`);
  await expect(parLeLien.getByRole("heading", { name: "Salon des Playoffs" })).toBeVisible({ timeout: 30_000 });
  expect(parLeLien.url()).toBe(salon);
  await expect(hote.getByText("3/8 joueurs")).toBeVisible({ timeout: 20_000 });

  // Un code qui ne mène nulle part le dit, et rend la main.
  await parLeLien.goto("/rejoindre/ZZZZZ");
  await expect(parLeLien.getByRole("heading", { name: "Plus de table ici" })).toBeVisible({ timeout: 20_000 });
  await expect(parLeLien.getByRole("link", { name: "Jouer" })).toHaveAttribute("href", "/jouer");

  await Promise.all(contextes.map((ctx) => ctx.close()));
});
