import { expect, test, type Page } from "@playwright/test";
import { cran, seConnecter } from "./parcours";

/**
 * Au clavier, le focus suit les étapes de la question — sans un seul Tab.
 *
 * Il tombait sur <body> à l'arrivée des propositions, et restait sur la
 * proposition choisie quand la certitude arrivait : des Tab à faire pendant
 * que le chrono courait, puis que la saignée coûtait des points. La manette,
 * elle, y allait seule. Relevé par l'audit d'accessibilité du 14 novembre
 * 2026 ; la règle est dans lib/a11y/focus-d-entree.ts.
 *
 * Chromium seulement : la répétition d'une touche tenue n'existe, pour un
 * parcours, que par le protocole de Chromium. Un KeyboardEvent envoyé par
 * dispatchEvent n'est pas « de confiance », n'active jamais un bouton, et ce
 * parcours passait sans la garde — vu le 14 novembre, puis corrigé.
 */
test.skip(({ browserName }) => browserName !== "chromium", "la répétition de touche passe par le protocole de Chromium");

const focus = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.testid ?? document.activeElement?.tagName ?? "rien");

test("au clavier, le focus suit la question, et une touche tenue n'engage rien", async ({ page }) => {
  test.setTimeout(90_000);
  await seConnecter(page);
  await page.goto("/solo");
  await cran(page, "Questions", "5").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });

  // Les propositions arrivent : le focus y est.
  await expect(page.locator('[data-testid="proposition"]:enabled').first()).toBeVisible({ timeout: 40_000 });
  await expect.poll(() => focus(page), { timeout: 5_000 }).toBe("proposition");

  // Entrée choisit : le focus passe à la certitude, qui arrête le chrono.
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("certitude").first()).toBeVisible({ timeout: 10_000 });
  await expect.poll(() => focus(page), { timeout: 5_000 }).toBe("certitude");

  // Une Entrée tenue se répète sur la tuile « Au hasard » que le focus vient
  // d'atteindre : sans la garde, elle engageait la réponse au plus bas.
  const cdp = await page.context().newCDPSession(page);
  const touche = { key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 };
  await cdp.send("Input.dispatchKeyEvent", { type: "keyDown", ...touche, autoRepeat: true, text: "\r" });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...touche });
  await page.waitForTimeout(800);
  await expect(page.getByRole("button", { name: /Question suivante|Voir le bilan/ })).toHaveCount(0);

  // Une vraie Entrée engage, et le focus va sur la suite.
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /Question suivante|Voir le bilan/ })).toBeFocused({ timeout: 20_000 });
});
