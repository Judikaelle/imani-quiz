import { expect, test, type Page } from "@playwright/test";
import { aller, seConnecter } from "./parcours";

/**
 * Debug › Dessins : chaque dessin se joue seul quand il arrive à l'écran, et
 * seulement là.
 *
 * Ce que les tests de lib/debug/revue-des-dessins.test.ts ne voient pas :
 * l'assemblage des questions y est gardé, pas la page. Or c'est elle qui
 * décide qu'un dessin part sans clic — la demande même de Tony — et que les
 * trois cents autres, plus bas, ne coûtent rien tant qu'on n'y descend pas.
 */

/** Combien de pixels encrés porte la toile n° `i` (échantillonnés). */
const encre = (page: Page, i: number) =>
  page.locator("canvas[data-dessin-qui-se-joue]").nth(i).evaluate((c: HTMLCanvasElement) => {
    const ctx = c.getContext("2d");
    if (!c.width || !ctx) return 0;
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let k = 0; k < d.length; k += 4 * 7) if (d[k + 3] > 0 && (d[k] < 240 || d[k + 1] < 240 || d[k + 2] < 240)) n++;
    return n;
  });

test("Debug › Dessins joue les dessins à l'écran, et eux seuls", async ({ page }) => {
  test.setTimeout(90_000);
  await seConnecter(page, "Pierre", "pierre");
  await aller(page, "/debug?onglet=contenu&section=dessins");

  const toiles = page.locator("canvas[data-dessin-qui-se-joue]");
  await expect(page.getByText(/questions avec un dessin/)).toBeVisible({ timeout: 30_000 });
  const derniere = (await toiles.count()) - 1;
  expect(derniere).toBeGreaterThan(100);

  // Le premier se dessine sans qu'on ait rien touché…
  await expect.poll(() => encre(page, 0), { timeout: 20_000 }).toBeGreaterThan(50);
  // … le dernier, tout en bas, attend qu'on y descende.
  expect(await encre(page, derniere)).toBe(0);

  await toiles.nth(derniere).scrollIntoViewIfNeeded();
  await expect.poll(() => encre(page, derniere), { timeout: 20_000 }).toBeGreaterThan(50);
});
