import { expect, test, type Page } from "@playwright/test";
import { cran, seConnecter } from "./parcours";

/**
 * « Quitter la partie ? » garde le focus sur le choix sûr.
 *
 * Ouverte depuis le menu de pause, la confirmation perdait son focus : la
 * pause se refermait dans le même geste et le rendait à la proposition
 * d'avant, derrière le voile. Une Entrée y répondait à une question cachée ;
 * à la manette, le curseur rentrait par le premier bouton, « Quitter ».
 * Relevé par l'audit d'accessibilité du 14 novembre 2026, reproduit par ce
 * parcours le même jour — il échouait, focus sur la proposition « 5 ».
 */
async function ouEstLeFocus(page: Page): Promise<string> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    return `${el?.dataset.testid ?? (el?.textContent ?? "").trim()}${el?.closest('[role="alertdialog"]') ? " (fenêtre)" : ""}`;
  });
}

async function uneQuestion(page: Page): Promise<void> {
  await seConnecter(page);
  await page.goto("/solo");
  await cran(page, "Questions", "5").click();
  await page.getByRole("button", { name: "Commencer" }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });
  await expect(page.locator('[data-testid="proposition"]:enabled').first()).toBeVisible({ timeout: 40_000 });
  await expect.poll(() => ouEstLeFocus(page), { timeout: 5_000 }).toBe("proposition");
}

test("la confirmation ouverte depuis la pause garde le focus sur « Continuer à jouer »", async ({ page }) => {
  test.setTimeout(90_000);
  await uneQuestion(page);
  await page.keyboard.press("Escape");
  const quitter = page.getByRole("button", { name: /Quitter la partie/ });
  await expect(quitter).toBeVisible({ timeout: 10_000 });
  await quitter.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alertdialog")).toBeVisible({ timeout: 10_000 });
  await expect.poll(() => ouEstLeFocus(page), { timeout: 3_000 }).toBe("Continuer à jouer (fenêtre)");
});

test("une pause refermée rend toujours le focus là d'où l'on venait", async ({ page }) => {
  // Le garde-fou de la correction : ne pas rendre le focus quand une autre
  // fenêtre s'ouvre ne doit pas l'empêcher de revenir quand on referme
  // simplement la pause.
  test.setTimeout(90_000);
  await uneQuestion(page);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Quitter la partie/ })).toBeVisible({ timeout: 10_000 });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: /Quitter la partie/ })).toBeHidden({ timeout: 10_000 });
  await expect.poll(() => ouEstLeFocus(page), { timeout: 3_000 }).toBe("proposition");
});
