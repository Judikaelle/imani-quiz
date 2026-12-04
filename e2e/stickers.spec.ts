import { expect, type Page, test } from "@playwright/test";
import { seConnecter } from "./parcours";

/**
 * Les stickers se décollent à la souris, comme un autocollant.
 *
 * Debug › Outils monte un vrai sticker, décollable, hors de toute partie :
 * c'est là qu'on tire dessus. Il vivait dans « Les pièces du reveal »,
 * retirées avec l'onglet Éprouver le 4 décembre 2026.
 */
async function ouvrirLesPieces(page: Page) {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=outils");
  const sticker = page.locator('[data-bloc="stickers"]');
  await expect(sticker).toBeVisible({ timeout: 20_000 });
  // Qu'il ait fini d'arriver : pendant son entrée il est agrandi, et un coin
  // visé à ce moment-là tombe à côté de la carte une fois posée.
  await page.waitForTimeout(800);
  // L'outil le pose sous la ligne de flottaison : un appui hors de la
  // fenêtre n'atteint rien.
  await sticker.scrollIntoViewIfNeeded();
  return sticker;
}

/** Saisit le coin bas-droit, et tire vers le haut-gauche de `part` de la carte, en plusieurs pas. */
async function tirer(page: Page, sticker: ReturnType<Page["locator"]>, part: number) {
  const b = (await sticker.boundingBox())!;
  const x0 = b.x + b.width - 8;
  const y0 = b.y + b.height - 8;
  await page.mouse.move(x0, y0);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(x0 - (b.width * part * i) / 8, y0 - (b.height * part * i) / 8);
}

test("tirer un coin loin décolle le sticker, qui s'en va", async ({ page }) => {
  const sticker = await ouvrirLesPieces(page);
  await tirer(page, sticker, 1.2);
  await expect(sticker).toHaveAttribute("data-pelage", "tenu");
  // Pendant le geste, le coin est retourné par-dessus la carte.
  await expect(page.locator(".candy-pelage__rabat")).toHaveCount(1);
  await page.mouse.up();
  await expect(sticker).toHaveAttribute("data-pelage", "parti", { timeout: 5_000 });
});

test("un petit geste se recolle, sans déchirer la carte", async ({ page }) => {
  const sticker = await ouvrirLesPieces(page);
  await tirer(page, sticker, 0.08);
  await page.mouse.up();
  await expect(sticker).toHaveAttribute("data-pelage", "colle", { timeout: 5_000 });
  await expect(page.locator(".candy-pelage__rabat")).toHaveCount(0);
});

test("posé, il reste : un sticker ne s'efface plus tout seul", async ({ page }) => {
  // Il s'effaçait en fondu au bout de deux secondes et demie. Il ne s'en va
  // plus que décollé.
  const sticker = await ouvrirLesPieces(page);
  await page.waitForTimeout(4_000);
  await expect(sticker).toHaveAttribute("data-pelage", "colle");
  const opacite = await sticker.evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(opacite).toBeGreaterThan(0.99);
});

test("un clic le décolle depuis le coin le plus proche, et il tombe", async ({ page }) => {
  const sticker = await ouvrirLesPieces(page);
  const b = (await sticker.boundingBox())!;
  await page.mouse.click(b.x + 12, b.y + 12);
  // Plus de déchirure : il se replie, puis tombe.
  await expect(page.locator(".candy-pelage__rabat")).toHaveCount(1);
  await expect(sticker).toHaveAttribute("data-pelage", "parti", { timeout: 5_000 });
});
