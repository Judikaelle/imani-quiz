import { expect, test } from "@playwright/test";
import { E2E_MOT_DE_PASSE } from "./env";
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

/**
 * L'écran de connexion, le menu et la barre système en anglais.
 *
 * Une personne dont le navigateur demande l'anglais, sans cookie, doit pouvoir
 * se connecter et trouver le menu dans sa langue — sans qu'aucun libellé
 * français ne reste.
 */
test("la connexion et le menu se lisent en anglais", async ({ browser }, info) => {
  const contexte = await browser.newContext({ locale: "en-US" });
  const page = await contexte.newPage();
  await page.addInitScript(() => {
    try {
      localStorage.setItem("duel-master-volume", "0");
      localStorage.setItem("duel-music-volume-full", "0");
      localStorage.setItem("duel-fx", "off");
      Object.defineProperty(navigator, "getGamepads", { value: () => [], configurable: true });
    } catch {
      /* stockage refusé : on s'en passe */
    }
  });
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Log in" })).toBeVisible();
  await page.getByPlaceholder("Username").fill("demo");
  await page.getByPlaceholder("Password").fill(E2E_MOT_DE_PASSE);
  await page.getByPlaceholder("Your nickname").fill("Testeuse");
  await page.screenshot({ path: `test-results/connexion-en-anglais-${info.project.name}.png` });
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("/", { timeout: 30_000 });
  const menu = page.getByRole("navigation", { name: "Main menu" });
  for (const nom of ["Play", "History", "Options", "What's new", "About"]) {
    await expect(menu.getByRole("link", { name: new RegExp(nom) })).toBeVisible();
  }
  await expect(page.getByText("Welcome, Testeuse")).toBeVisible();
  await expect(page.getByRole("button", { name: "Mute" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Go to the main menu" })).toBeVisible();
  await page.screenshot({ path: `test-results/menu-en-anglais-${info.project.name}.png` });
  await contexte.close();
});
