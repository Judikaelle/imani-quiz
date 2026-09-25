import { expect, type Page, test } from "@playwright/test";
import { seConnecter } from "./parcours";

/**
 * Les stickers se décollent à la souris, comme un autocollant — et se
 * posent, au choix, sur du vinyle blanc ou transparent.
 *
 * L'outil « Les pièces du reveal » du debug monte un vrai sticker, décollable,
 * hors de toute partie : c'est là qu'on tire dessus.
 */
async function ouvrirLesPieces(page: Page) {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=eprouver&outil=pieces");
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

test("resté collé quand le projecteur s'en va, il reste à l'écran — jusqu'à ce qu'on le décolle", async ({ page }) => {
  // La partie fabriquée : trois questions justes des deux côtés, sur la même
  // certitude — « Même mise » s'y colle à coup sûr.
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=eprouver");
  await page.getByRole("button", { name: "Ouvrir le reveal" }).click();
  await page.waitForURL(/\/duel\/[0-9a-f-]+$/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Lancer le reveal" }).click();
  const sticker = page.getByRole("button", { name: /^Même mise — cliquer pour décoller$/ }).first();
  await expect(sticker).toBeVisible({ timeout: 40_000 });

  // Bien au-delà de sa fenêtre d'autrefois (cinq secondes) : il est encore là.
  await page.waitForTimeout(6_000);
  await expect(sticker).toBeVisible();

  // On quitte le projecteur : il se détache, et reste posé sur l'écran suivant.
  await page.getByRole("button", { name: "Aller au menu principal" }).click();
  await page.waitForURL((url) => url.pathname === "/", { timeout: 20_000 });
  const surLaPlanche = page.locator("[data-planche]").getByRole("button", { name: /Même mise/ }).first();
  await expect(surLaPlanche).toBeVisible({ timeout: 10_000 });

  // Et il se décolle comme n'importe quel sticker.
  const avant = await page.locator("[data-planche]").getByRole("button").count();
  await surLaPlanche.click();
  await expect.poll(() => page.locator("[data-planche]").getByRole("button").count(), { timeout: 5_000 }).toBe(avant - 1);
});

test("décollé de la pile du projecteur, un sticker ne revient pas", async ({ page }) => {
  // La pile le remettait au tic d'horloge suivant : on le décollait, il
  // reparaissait aussitôt.
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=eprouver");
  await page.getByRole("button", { name: "Ouvrir le reveal" }).click();
  await page.waitForURL(/\/duel\/[0-9a-f-]+$/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Lancer le reveal" }).click();
  const memeMise = page.locator('[data-bloc="stickers"][aria-label^="Même mise"]');
  await expect(memeMise).toHaveCount(1, { timeout: 40_000 });
  await memeMise.click();
  await expect(memeMise).toHaveCount(0, { timeout: 5_000 });
  // Plusieurs secondes d'horloge : il ne se recolle pas tout seul.
  await page.waitForTimeout(2_500);
  await expect(memeMise).toHaveCount(0);
});

test("le Banc pose les stickers sur du vinyle transparent", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=regler");
  await expect(page.getByText("La bonne réponse", { exact: true })).toBeVisible({ timeout: 20_000 });
  // « Dernière question ! » y est posée dès le début de la frise.
  await page.getByLabel("cas joué").selectOption({ label: "La dernière" });
  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const sticker = page.locator('[data-bloc="stickers"]');
  await piste.fill("0");
  await expect.poll(() => sticker.count(), { timeout: 15_000 }).toBe(1);

  // Cliquer le bloc ouvre ses réglages ; le vinyle y est à côté de la rareté.
  await sticker.click({ force: true });
  await page.getByRole("button", { name: "vinyle transparent" }).click();
  await expect(sticker.locator(".sticker--vinyle-transparent").first()).toBeAttached();
  await expect(sticker.locator(".sticker-brillance").first()).toBeAttached();
});
