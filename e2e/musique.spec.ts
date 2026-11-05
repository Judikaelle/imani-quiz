import { expect, type Page, test } from "@playwright/test";
import { partieContreUnBot, seConnecter } from "./parcours";

/**
 * Coupée, la musique ne se télécharge pas.
 *
 * Ce n'est pas qu'une économie de bande passante. Sous Firefox, un `<audio>`
 * dont la source est posée pendant qu'une navigation complète démarre reste
 * accroché au chargement de la page SUIVANTE : son `load` tarde des secondes,
 * ou ne vient plus. Or la réponse de /api/musique tombe juste à l'arrivée sur
 * un écran, c'est-à-dire au moment où un parcours enchaîne son `page.goto`.
 * C'est ce qui a fait expirer neuf parcours en Firefox le 27 octobre 2026,
 * tous sur le premier `goto` qui suit la connexion ; et ce que `aller`
 * contournait depuis septembre sans en connaître la cause (e2e/parcours.ts).
 *
 * Les parcours coupent le son : ne rien télécharger quand c'est coupé leur
 * retire donc le piège. Chez qui joue avec la musique, la course reste
 * possible, mais elle demande une navigation complète dans les quelques
 * millisecondes où la piste arrive.
 */

/**
 * Les pistes de musique demandées au serveur, depuis l'appel.
 *
 * Les effets sonores (`/audio/duel-fx/`) n'en sont pas : ils passent par
 * `fetch`, que Firefox ne compte pas dans le `load` d'une page.
 */
function pistesDemandees(page: Page): string[] {
  const demandees: string[] = [];
  page.on("request", (requete) => {
    const chemin = new URL(requete.url()).pathname;
    if (chemin.startsWith("/audio/duel/") || chemin.startsWith("/audio/duel-menu/")) demandees.push(chemin);
  });
  return demandees;
}

/**
 * Le lecteur a sa piste, et il est au repos sans l'avoir chargée.
 *
 * Qu'il ait sa piste d'abord : sans elle, ne rien télécharger ne prouverait
 * rien. Puis qu'il soit au repos (`NETWORK_IDLE`) — suspendu d'emblée s'il
 * n'a rien demandé, ou seulement une fois la piste reçue en entier : c'est ce
 * qui rend l'absence de requête lisible sans attendre au jugé.
 */
async function auReposSansRienCharger(page: Page, lecteur: ReturnType<Page["locator"]>, demandees: string[]) {
  await expect(lecteur).toBeAttached({ timeout: 20_000 });
  await expect(lecteur).toHaveJSProperty("networkState", 1);
  expect(demandees).toEqual([]);
  await expect(lecteur).toHaveJSProperty("readyState", 0);
}

test("coupée, la musique du menu ne se télécharge pas", async ({ page }) => {
  const demandees = pistesDemandees(page);
  await seConnecter(page);
  await auReposSansRienCharger(page, page.locator('audio[src^="/audio/duel-menu/"]'), demandees);
});

test("coupée, la musique d'une salle ne se télécharge pas", async ({ page }) => {
  await seConnecter(page);
  const demandees = pistesDemandees(page);
  await partieContreUnBot(page, { lancer: false });
  // Le thème du salon et le lecteur des questions, déjà montés au salon.
  const lecteurs = page.locator("audio");
  await expect(lecteurs).toHaveCount(2, { timeout: 20_000 });
  await auReposSansRienCharger(page, lecteurs.first(), demandees);
  await auReposSansRienCharger(page, lecteurs.last(), demandees);
});
