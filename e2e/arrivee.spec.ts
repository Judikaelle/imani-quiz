import { createClient } from "@libsql/client";
import { expect, test } from "@playwright/test";
import { E2E_ENV } from "./env";
import { jouerJusquAuProjecteur, partieContreUnBot } from "./parcours";

/**
 * Le tunnel d'arrivée (lib/arrivee/), de bout en bout : un navigateur neuf
 * arrive de Google sur l'accueil, joue l'essai, choisit un pseudo, lance une
 * partie et la finit — et chacune des cinq étapes s'écrit, une fois, sous le
 * même visiteur anonyme, avec la source de l'arrivée.
 *
 * Le serveur des parcours est en local, où rien ne se compte d'ordinaire :
 * playwright.config.ts lui pose `TQ_ARRIVEES_LOCALES`.
 */
test("les cinq étapes d'une première visite s'écrivent, une fois chacune", async ({ page, context }) => {
  await page.addInitScript(() => {
    // Le son coupé, les manettes masquées, le tuto vu — comme seConnecter, qu'on ne peut pas appeler : il part de /login.
    localStorage.setItem("duel-master-volume", "0");
    localStorage.setItem("duel-music-volume-full", "0");
    localStorage.setItem("duel-fx", "off");
    localStorage.setItem("duel-tuto-points-vu", "1");
    if (!("__pad" in window)) Object.defineProperty(navigator, "getGamepads", { value: () => [], configurable: true });
  });

  // Un réseau lent : l'essai est joué avant que le serveur ait répondu à l'accueil. Les deux étapes doivent rester au même visiteur.
  await page.route("**/api/arrivee", async (route) => {
    if (route.request().postDataJSON().etape === "accueil") await new Promise((f) => setTimeout(f, 1_500));
    await route.continue();
  });

  await page.goto("/", { referer: "https://www.google.fr/search?q=quiz" });
  const essai = page.locator("section[aria-labelledby=essai]");
  const essaiNote = page.waitForResponse((r) => r.url().includes("/api/arrivee") && r.request().postDataJSON().etape === "essai");
  await essai.getByRole("button", { name: "Trois" }).click();
  await essai.getByRole("button", { name: /Les yeux fermés/ }).click();
  await expect(essai.getByText("Bonne réponse !")).toBeVisible();
  // Personne ne choisit un pseudo dans la seconde et demie : le robot, si.
  await essaiNote;

  await page.getByRole("link", { name: /Jouer/ }).first().click();
  await page.getByLabel("Ton pseudo", { exact: true }).fill("Arrivante");
  await page.getByRole("button", { name: /Jouer/ }).click();
  await page.waitForURL("/", { timeout: 30_000 });

  await partieContreUnBot(page);
  await jouerJusquAuProjecteur(page);

  const visiteur = (await context.cookies()).find((c) => c.name === "tq-visite");
  expect(visiteur?.value).toMatch(/^[0-9a-f-]{36}$/);
  expect(visiteur?.httpOnly).toBe(true);

  // Le serveur écrit dans ce même fichier, et les autres parcours aussi : on attend son tour plutôt que d'échouer sur « database is locked ».
  const base = createClient({ url: E2E_ENV.TURSO_DUEL_DATABASE_URL, timeout: 5_000 });
  const lire = async () =>
    (await base.execute({ sql: "select etape, appareil, source, langue from etape_d_arrivee where visiteur = ? order by quand_ms", args: [visiteur!.value] })).rows.map(
      (r) => `${r.etape} ${r.appareil} ${r.source} ${r.langue}`,
    );
  // La fin part quand le projecteur s'allume, sans attendre de réponse.
  await expect.poll(lire, { timeout: 15_000 }).toEqual([
    "accueil ordinateur google fr",
    "essai ordinateur google fr",
    "pseudo ordinateur google fr",
    "partie ordinateur google fr",
    "fin ordinateur google fr",
  ]);

  // Revenir sur l'accueil — sans session, sinon c'est le menu — ne réécrit rien, et ne coûte même pas une requête.
  await context.clearCookies({ name: "session" });
  const envois: string[] = [];
  page.on("request", (r) => r.url().includes("/api/arrivee") && envois.push(r.url()));
  await page.goto("/");
  await expect(page.locator("section[aria-labelledby=essai]")).toBeVisible();
  await page.waitForTimeout(500);
  expect(envois).toEqual([]);
  expect(await lire()).toHaveLength(5);
  base.close();
});
