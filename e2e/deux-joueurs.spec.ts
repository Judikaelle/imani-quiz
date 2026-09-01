import { expect, test } from "@playwright/test";
import { porteDuProjecteur, repondreSansAttendre, seConnecter } from "./parcours";

/**
 * Le seul parcours qui met deux vrais joueurs face à face.
 *
 * Il existe pour deux règles qu'aucun test de fonction ne montre à l'écran :
 * l'hôte donne le rythme du projecteur, et couper court au récapitulatif
 * demande l'accord des deux. Le reste des parcours joue contre le bot, qui dit
 * toujours oui — c'est-à-dire qui ne montre jamais ni l'un ni l'autre.
 */
test("l'hôte mène le projecteur, et le récapitulatif se décide à deux", async ({ browser }) => {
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

  // L'invité n'a pas la main sur l'avance : il le voit dit, plutôt que de
  // chercher un bouton qui n'existe pas.
  await b.getByRole("button", { name: "Tout afficher" }).click();
  await expect(b.getByText(/donne le rythme/)).toBeVisible({ timeout: 20_000 });
  await expect(b.getByRole("button", { name: /Question suivante|Voir le résultat/ })).toHaveCount(0);

  // L'hôte, lui, avance sans attendre personne — et les deux écrans suivent.
  await a.getByRole("button", { name: "Tout afficher" }).click();
  await a.getByRole("button", { name: /Question suivante|Voir le résultat/ }).click();
  await expect(a.getByText("2/5")).toBeVisible({ timeout: 20_000 });
  await expect(b.getByText("2/5")).toBeVisible({ timeout: 20_000 });

  // Couper court, en revanche, escamote ce que l'autre n'a pas fini de lire :
  // les deux doivent le vouloir.
  await b.getByRole("button", { name: /Passer au récapitulatif/ }).click();
  await expect(b.getByRole("button", { name: "En attente…" })).toBeVisible({ timeout: 20_000 });
  await expect(a.getByText(/Tony demande le récapitulatif/)).toBeVisible({ timeout: 20_000 });
  await expect(a.getByRole("heading", { name: /Victoire|Défaite|Égalité/ })).toHaveCount(0);

  const daccord = a.getByRole("button", { name: /D'accord/ });
  await expect(daccord).toBeVisible({ timeout: 20_000 });
  await daccord.click();

  // Le projecteur rend la main, des deux côtés.
  await expect(a.getByRole("heading", { name: /Victoire|Défaite|Égalité/ })).toBeVisible({ timeout: 30_000 });
  await expect(b.getByRole("heading", { name: /Victoire|Défaite|Égalité/ })).toBeVisible({ timeout: 30_000 });

  await hote.close();
  await invite.close();
});
