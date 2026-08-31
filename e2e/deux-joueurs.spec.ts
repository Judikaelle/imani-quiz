import { expect, test } from "@playwright/test";
import { porteDuProjecteur, repondreSansAttendre, seConnecter } from "./parcours";

/**
 * Le seul parcours qui met deux vrais joueurs face à face.
 *
 * Il existe pour une règle qu'aucun test de fonction ne peut montrer à
 * l'écran : le projecteur n'avance que si les deux le demandent. Le reste des
 * parcours joue contre le bot, qui dit toujours oui — c'est-à-dire qui ne
 * montre jamais l'attente.
 */
test("le projecteur attend l'accord des deux joueurs", async ({ browser }) => {
  test.setTimeout(180_000);
  const hote = await browser.newContext();
  const invite = await browser.newContext();
  const a = await hote.newPage();
  const b = await invite.newPage();

  await seConnecter(a, "Pierre", "pierre");
  await seConnecter(b, "Tony", "tony");

  // Cinq questions, le plus court format proposé.
  await a.goto("/duel");
  await a.getByLabel("Valeur précédente").first().click();
  await a.getByRole("button", { name: "Créer un duel" }).click();
  await expect(a.getByRole("heading", { name: "Salon" })).toBeVisible({ timeout: 30_000 });

  // Sans code : on rejoint le dernier duel en attente.
  await b.goto("/duel");
  await b.getByRole("button", { name: "Rejoindre" }).click();
  await expect(b.getByRole("heading", { name: "Salon" })).toBeVisible({ timeout: 30_000 });

  await a.getByRole("button", { name: "Je suis en place" }).click();
  await b.getByRole("button", { name: "Je suis en place" }).click();

  for (let tour = 1; tour <= 5; tour++) {
    await repondreSansAttendre(a);
    await repondreSansAttendre(b);
    if (tour < 5) await expect(a.getByText(`Question ${tour + 1}/5`)).toBeVisible({ timeout: 45_000 });
  }

  await expect(porteDuProjecteur(a)).toBeVisible({ timeout: 45_000 });
  await porteDuProjecteur(a).click();

  // Une carte déroulée jusqu'au bout, puis l'hôte demande la suite.
  await a.getByRole("button", { name: "Tout afficher" }).click();
  await a.getByRole("button", { name: /Question suivante|Voir le résultat/ }).click();

  // Lui attend ; l'autre est prévenu, et se voit proposer le même geste.
  await expect(a.getByRole("button", { name: "En attente…" })).toBeVisible({ timeout: 20_000 });
  await expect(b.getByText(/Pierre demande/)).toBeVisible({ timeout: 20_000 });
  await expect(a.getByText("2/5")).toHaveCount(0, { timeout: 5_000 });

  const daccord = b.getByRole("button", { name: /D'accord/ });
  await expect(daccord).toBeVisible({ timeout: 20_000 });
  await daccord.click();

  // Les deux écrans passent ensemble à la carte suivante.
  await expect(a.getByText("2/5")).toBeVisible({ timeout: 20_000 });
  await expect(b.getByText("2/5")).toBeVisible({ timeout: 20_000 });

  await hote.close();
  await invite.close();
});
