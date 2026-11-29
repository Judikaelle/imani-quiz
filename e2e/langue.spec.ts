import { expect, test } from "@playwright/test";
import { seConnecter } from "./parcours";

/**
 * Le choix de la langue : dans les Options, et sur l'écran de connexion pour
 * qui n'a pas encore de compte. Le cookie `tq-langue` porte le choix.
 */
test("on passe en anglais depuis les Options, et le choix tient", async ({ page }) => {
  const messages: string[] = [];
  page.on("console", (m) => messages.push(m.text()));

  await seConnecter(page);
  await page.goto("/options");
  await page.getByRole("button", { name: "Affichage" }).click();
  const anglais = page.getByRole("button", { name: "English" });
  await expect(page.getByRole("button", { name: "Français" })).toHaveAttribute("aria-pressed", "true");
  await anglais.click();

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText("Language", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "English" })).toHaveAttribute("aria-pressed", "true");
  expect(messages.filter((m) => /hydrat/i.test(m))).toEqual([]);

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("sans cookie, une langue inconnue sert l'anglais, et la connexion laisse choisir", async ({ browser }) => {
  const contexte = await browser.newContext({ locale: "de-DE" });
  const page = await contexte.newPage();
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await contexte.close();
});
