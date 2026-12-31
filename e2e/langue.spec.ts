import { expect, test } from "@playwright/test";
import { E2E_MOT_DE_PASSE } from "./env";
import { cran, finDePartie, ouvrirUnSalon, repondreSansAttendre, seConnecter } from "./parcours";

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
  const anglais = page.getByRole("button", { name: "English", exact: true });
  await expect(page.getByRole("button", { name: "Français", exact: true })).toHaveAttribute("aria-pressed", "true");
  await anglais.click();

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText("Language", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "English", exact: true })).toHaveAttribute("aria-pressed", "true");
  expect(messages.filter((m) => /hydrat/i.test(m))).toEqual([]);

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("sans cookie, une langue inconnue sert l'anglais, et le drapeau de la barre change la langue", async ({ browser }, info) => {
  const contexte = await browser.newContext({ locale: "de-DE" });
  const page = await contexte.newPage();
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const bouton = page.getByRole("button", { name: "Language: English" });
  await expect(bouton).toHaveAttribute("aria-expanded", "false");
  await bouton.click();
  await expect(bouton).toHaveAttribute("aria-expanded", "true");
  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitemradio", { name: "English" })).toHaveAttribute("aria-checked", "true");
  await page.screenshot({ path: `test-results/drapeau-menu-en-${info.project.name}.png` });
  // Échap ferme le menu sans rien changer.
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(bouton).toBeFocused();
  await bouton.click();
  await menu.getByRole("menuitemradio", { name: "Français" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  const boutonFr = page.getByRole("button", { name: "Langue : Français" });
  await expect(boutonFr).toBeVisible();
  await expect(menu).toHaveCount(0);
  await boutonFr.click();
  await page.screenshot({ path: `test-results/drapeau-menu-fr-${info.project.name}.png` });
  // Un clic à côté le ferme.
  await page.mouse.click(300, 400);
  await expect(menu).toHaveCount(0);
  await contexte.close();
});

test("un navigateur anglophone arrive sur l'accueil anglais, et garde le français une fois choisi", async ({ browser }) => {
  const contexte = await browser.newContext({ locale: "en-US" });
  await contexte.addInitScript(() => {
    localStorage.setItem("duel-master-volume", "0");
    localStorage.setItem("duel-music-volume-full", "0");
    localStorage.setItem("duel-fx", "off");
    Object.defineProperty(navigator, "getGamepads", { value: () => [], configurable: true });
  });
  const page = await contexte.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "Language: English" }).click();
  await page.getByRole("menu").getByRole("menuitemradio", { name: "Français" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await contexte.close();
});

/**
 * Sur l'accueil public, la langue vient de l'adresse et non du cookie : le
 * drapeau ne changeait rien à la première visite (Pierre, 16 décembre 2026).
 */
test("sur l'accueil public, le drapeau change la langue, aller et retour", async ({ browser }) => {
  const contexte = await browser.newContext({ locale: "fr-FR" });
  // Sans seConnecter, ni son coupé ni manettes masquées : un stick qui dérive cliquait « Jouer » à notre place.
  await contexte.addInitScript(() => {
    localStorage.setItem("duel-master-volume", "0");
    localStorage.setItem("duel-music-volume-full", "0");
    localStorage.setItem("duel-fx", "off");
    Object.defineProperty(navigator, "getGamepads", { value: () => [], configurable: true });
  });
  const page = await contexte.newPage();
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await page.getByRole("button", { name: "Langue : Français" }).click();
  await page.getByRole("menu").getByRole("menuitemradio", { name: "English" }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "Language: English" }).click();
  await page.getByRole("menu").getByRole("menuitemradio", { name: "Français" }).click();
  await expect(page).toHaveURL(/\/$/);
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
  for (const nom of ["Play", "Options", "What's new", "About"]) {
    await expect(menu.getByRole("link", { name: new RegExp(nom) })).toBeVisible();
  }
  await expect(menu.getByRole("link", { name: /History/ })).toHaveCount(0);
  await expect(page.getByText("Welcome, Testeuse")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Imani Quiz" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Mute" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Go to the main menu" })).toBeVisible();
  // Animations finies : une capture prise en route montre deux écrans superposés.
  const capture = (nom: string) =>
    page.screenshot({ path: `test-results/${nom}-en-anglais-${info.project.name}.png`, animations: "disabled" });
  await capture("menu");

  await page.goto("/jouer");
  await expect(page.getByRole("heading", { name: "Play" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Multiplayer/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Practice/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Join" })).toBeVisible();
  await expect(page.getByLabel("Table code")).toBeVisible();
  await capture("jouer");

  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Resume" })).toBeVisible();
  await capture("pause");
  await page.keyboard.press("Escape");

  await page.goto("/une-adresse-qui-n-existe-pas");
  await expect(page.getByText("This address leads nowhere")).toBeVisible();
  await expect(page.getByRole("link", { name: "Back to menu" })).toBeVisible();
  await capture("404");
  await contexte.close();
});

/**
 * Le tour des écrans en anglais : Entraînement de la configuration au bilan,
 * salon du Multijoueur et tuto des points, Options (Audio), et l'Historique
 * masqué aux invités. Une seule séance d'Entraînement pour tout ça.
 *
 * La séance s'ouvre dans la langue de l'interface : les questions viennent de
 * leur traduction (lib/corpus/traductions.ts), et tout ce qui les entoure se
 * lit dans la langue — réglages, chrono, certitudes, correction, bilan. Chaque capture attend le titre de son écran, puis part
 * animations finies (`animations: "disabled"`) : une image prise en route
 * montrerait deux écrans superposés. Elles vont dans test-results/ et se
 * regardent à l'œil : un débordement ou du français resté ne se lit pas dans
 * le DOM.
 */
test("les écrans du jeu se lisent en anglais : Entraînement, salon et tuto, Options — sans Historique pour un invité", async ({ browser }, info) => {
  test.setTimeout(330_000);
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
  await page.getByPlaceholder("Username").fill("demo");
  await page.getByPlaceholder("Password").fill(E2E_MOT_DE_PASSE);
  await page.getByPlaceholder("Your nickname").fill("Testeuse");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("/", { timeout: 30_000 });

  const capture = (nom: string) =>
    page.screenshot({ path: `test-results/tour-${nom}-en-anglais-${info.project.name}.png`, animations: "disabled" });

  // L'Entraînement : une séance de cinq questions, jusqu'au bilan.
  await page.goto("/solo");
  await expect(page.getByRole("heading", { name: "Practice" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Start a session/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Adjust the session" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your latest sessions" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What you retain" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Subjects: All subjects/ })).toBeVisible();
  await expect(page.getByText(/Every question gives you 15 seconds/)).toBeVisible();
  await capture("solo-configuration");

  await cran(page, "Questions", "5").click();
  await page.getByRole("button", { name: /Start a session/ }).click();
  await page.waitForURL(/\/solo\/[0-9a-f-]+$/, { timeout: 60_000 });

  await expect(page.getByText("Reading the question…")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("progressbar", { name: "Time left" })).toBeVisible();
  await expect(page.getByText("Question 1/5")).toBeVisible();
  // L'énoncé traduit, et non le français : un invité joue le corpus — ici le
  // semis des parcours (scripts/semer-e2e.ts) —, anglais compris.
  await expect(page.getByRole("paragraph").filter({ hasText: /(History|Geography|Science) — question \d+|What is the difference/ }).first()).toBeVisible();
  const active = page.locator('[data-testid="proposition"]:enabled').first();
  await expect(active).toBeVisible({ timeout: 40_000 });
  await active.click();
  // Les cinq certitudes, dans la langue, et l'invitation à la valider.
  await expect(page.getByText("You can still change your mind.")).toBeVisible();
  for (const nom of ["Guessing", "Not really", "So-so", "Pretty sure", "Eyes closed"]) {
    await expect(page.getByTestId("certitude").filter({ hasText: nom })).toBeVisible();
  }
  await capture("solo-question");

  await page.getByTestId("certitude").first().click();
  const verdict = page.getByText("Right", { exact: true }).or(page.getByText("Wrong", { exact: true }));
  await expect(verdict.first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole("button", { name: /Next question/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Pause/ })).toBeVisible();
  await capture("solo-correction");

  const bilan = page.getByRole("heading", { name: "Session over" });
  for (let i = 0; i < 8; i++) {
    await page.getByRole("button", { name: /Next question|See the summary/ }).click();
    await expect(active.or(bilan).first()).toBeVisible({ timeout: 40_000 });
    if (await bilan.isVisible()) break;
    await active.click();
    await page.getByTestId("certitude").first().click();
    await expect(verdict.first()).toBeVisible({ timeout: 20_000 });
  }

  await page.waitForURL(/\/solo\/[0-9a-f-]+\/recap$/, { timeout: 30_000 });
  await expect(bilan).toBeVisible();
  await expect(page.getByRole("heading", { name: "Question by question" })).toBeVisible();
  await expect(page.getByText("best streak")).toBeVisible();
  await expect(page.getByRole("link", { name: "Another session" })).toBeVisible();
  // Un invité n'a pas d'Historique : le bilan ne l'y envoie pas.
  await expect(page.getByRole("link", { name: "Review my mistakes" })).toHaveCount(0);
  await capture("solo-bilan");

  // Et la liste de l'écran d'accueil de l'Entraînement parle anglais, elle aussi.
  await page.goto("/solo");
  await expect(page.getByText(/Out of \d+ questions? met/)).toBeVisible({ timeout: 20_000 });

  // Le salon du Multijoueur.
  await page.goto("/multi");
  await expect(page.getByRole("heading", { name: /Lobby/ })).toBeVisible({ timeout: 30_000 });
  // Lue par les lecteurs d’écran seulement, depuis la piste A du salon.
  await expect(page.getByText("Two to eight players, the same questions at the same time.")).toBeAttached();
  await expect(page.getByRole("button", { name: /Discover the game/ })).toBeVisible();
  // La première visite ouvre seule le tuto des points : son récit parle anglais, lui aussi.
  const tuto = page.getByRole("dialog");
  await expect(tuto).toBeVisible({ timeout: 10_000 });
  await expect(tuto.getByText("What you know counts.")).toBeVisible({ timeout: 15_000 });
  await capture("tuto");
  // Jusqu'à la scène « Answering = 30 » : ses propositions fusionnées en
  // objet l'arrêtaient net, avant que le pot de points ne se pose. Le bouton
  // n'arrive qu'à la fin du principe, un peu plus d'une minute.
  await tuto.getByRole("button", { name: "Understand the points ›" }).click({ timeout: 100_000, force: true });
  await expect(tuto.getByRole("heading", { name: /^Answering = \d+/ })).toBeVisible();
  await expect(tuto.getByText("Your points", { exact: true })).toBeVisible({ timeout: 15_000 });
  await capture("tuto-repondre");
  await page.keyboard.press("Escape");
  await expect(tuto).toHaveCount(0);
  await capture("salon");

  // Les Options, rubrique Audio.
  await page.goto("/options");
  await expect(page.getByRole("heading", { name: "Options" })).toBeVisible();
  await page.getByRole("button", { name: "Audio" }).click();
  await expect(page.getByText("Sound effects", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Music", { exact: true }).first()).toBeVisible();
  await capture("options-audio");

  // L'Historique est masqué aux invités tant qu'il n'y a pas de comptes
  // (Pierre, 13 décembre 2026) : ni entrée au menu, ni onglet par l'adresse.
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Options" })).toBeVisible();
  await expect(page.getByRole("link", { name: "History" })).toHaveCount(0);
  for (const onglet of ["/historique", "/historique/statistiques", "/historique/album"]) {
    await page.goto(onglet);
    await expect(page).toHaveURL(/\/$/);
  }
  await contexte.close();
});

test("un navigateur hispanophone arrive en espagnol, et joue des questions en espagnol", async ({ browser }, info) => {
  test.setTimeout(120_000);
  const contexte = await browser.newContext({ locale: "es-MX" });
  const page = await contexte.newPage();
  await page.addInitScript(() => {
    localStorage.setItem("duel-master-volume", "0");
    localStorage.setItem("duel-music-volume-full", "0");
    localStorage.setItem("duel-fx", "off");
    localStorage.setItem("duel-tuto-points-vu", "1");
    Object.defineProperty(navigator, "getGamepads", { value: () => [], configurable: true });
  });
  await page.goto("/");
  await expect(page).toHaveURL(/\/es$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.screenshot({ path: `test-results/accueil-en-espagnol-${info.project.name}.png`, fullPage: true });
  // D'une langue préfixée à une autre, sans repasser par le français.
  await page.getByRole("link", { name: "English", exact: true }).click();
  await expect(page).toHaveURL(/\/en$/);
  await page.getByRole("link", { name: "Español", exact: true }).click();
  await expect(page).toHaveURL(/\/es$/);

  await page.goto("/login");
  await page.getByRole("textbox").first().fill("Lucía");
  await page.keyboard.press("Enter");
  await page.waitForURL("/", { timeout: 30_000 });
  await page.goto("/multi");
  await page.screenshot({ path: `test-results/salon-en-espagnol-${info.project.name}.png` });
  await expect(page.locator("[data-code-du-salon]")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("radiogroup", { name: /Bots/ }).getByRole("radio", { name: "1", exact: true }).click();
  await expect(page.getByText(/2\/8/)).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: /partida/ }).last().click();
  await expect(page.getByText(/(Historia|Geografía|Ciencias) — pregunta \d+/).first()).toBeVisible({ timeout: 40_000 });
  await page.screenshot({ path: `test-results/question-en-espagnol-${info.project.name}.png` });
  await contexte.close();
});

/**
 * Une table, deux langues (Pierre, 31 décembre 2026) : la partie ouverte en
 * français, une invitée au navigateur anglophone lit les questions en anglais.
 */
test("à la même table, chaque personne lit les questions dans sa langue", async ({ browser }) => {
  test.setTimeout(240_000);
  const [hoteCtx, inviteCtx] = await Promise.all([browser.newContext(), browser.newContext({ locale: "en-US" })]);
  const [hote, invite] = await Promise.all([hoteCtx.newPage(), inviteCtx.newPage()]);
  await seConnecter(hote, "Pierre", "pierre");
  await ouvrirUnSalon(hote);
  await cran(hote, "Questions", "5").click();
  await cran(hote, "Temps par question", "10 s").click();
  const code = (await hote.locator("[data-code-du-salon]").textContent())?.trim() ?? "";

  await invite.addInitScript(() => {
    localStorage.setItem("duel-master-volume", "0");
    localStorage.setItem("duel-music-volume-full", "0");
    localStorage.setItem("duel-fx", "off");
    localStorage.setItem("duel-tuto-points-vu", "1");
    Object.defineProperty(navigator, "getGamepads", { value: () => [], configurable: true });
  });
  await invite.goto(`/rejoindre/${code}`);
  await invite.getByLabel("Your nickname", { exact: true }).fill("Amy");
  await invite.getByRole("button", { name: /Play/ }).click();
  await expect(hote.getByText("2/8 joueurs")).toBeVisible({ timeout: 30_000 });
  await hote.getByRole("button", { name: "Lancer la partie" }).click();

  const enAnglais = /(History|Geography|Science) — question \d+\?|What is the difference/;
  await expect(invite.getByText(enAnglais).first()).toBeVisible({ timeout: 40_000 });
  await expect(hote.getByTestId("proposition").first()).toBeVisible({ timeout: 40_000 });
  await expect(hote.getByText(enAnglais)).toHaveCount(0);

  for (let q = 1; q <= 5; q++) {
    await expect(invite.locator(`[data-question="${q}"]`).first()).toBeVisible({ timeout: 45_000 });
    await Promise.all([repondreSansAttendre(hote), repondreSansAttendre(invite)]);
  }
  // Et le reveal explique la réponse à chacun dans la sienne.
  await expect(finDePartie(invite)).toBeVisible({ timeout: 45_000 });
  await expect(invite.locator("[data-a-retenir]")).toContainText("A control explanation", { timeout: 40_000 });
  await expect(hote.locator("[data-a-retenir]")).toContainText("Une explication de contrôle", { timeout: 40_000 });
  await Promise.all([hoteCtx.close(), inviteCtx.close()]);
});
