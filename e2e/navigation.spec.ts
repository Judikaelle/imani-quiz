import { expect, test } from "@playwright/test";
import { aller, partieContreUnBot, seConnecter } from "./parcours";

/**
 * La barre système, écran par écran.
 *
 * Ses conditions d'affichage ont changé deux fois de sens en deux demandes :
 * c'est exactement le genre de règle qui régresse sans qu'on s'en aperçoive,
 * parce qu'elle ne casse rien — elle montre juste le mauvais bouton.
 */
const barre = (page: import("@playwright/test").Page) => page.getByRole("navigation", { name: "Navigation du jeu" });

test("le menu principal porte le repère, sans retour", async ({ page }) => {
  await seConnecter(page);
  await expect(barre(page).getByRole("button", { name: "Aller au menu principal" })).toBeVisible();
  await expect(barre(page).getByRole("button", { name: /^Retour vers/ })).toHaveCount(0);
});

test("un écran de menu montre le menu, et lui seul", async ({ page }) => {
  // Revenir et rentrer y sont le même geste : le retour n'apparaît qu'un cran
  // plus loin, à droite du menu.
  await seConnecter(page);
  await page.goto("/options");
  await expect(barre(page).getByRole("button", { name: "Aller au menu principal" })).toBeVisible();
  await expect(barre(page).getByRole("button", { name: /^Retour vers/ })).toHaveCount(0);
  await barre(page).getByRole("button", { name: "Aller au menu principal" }).click();
  await expect(page.getByRole("link", { name: /Jouer/ }).first()).toBeVisible();
});

test("une salle montre les deux, le menu d'abord", async ({ page }) => {
  await seConnecter(page);
  await partieContreUnBot(page, { lancer: false });
  // La partie n'a pas commencé, mais le salon compte déjà comme une partie :
  // le quitter l'abandonne. Seul le menu s'affiche donc.
  await expect(barre(page).getByRole("button", { name: "Aller au menu principal" })).toBeVisible();
});

test("pendant une partie, le retour disparaît et le menu demande confirmation", async ({ page }) => {
  await seConnecter(page);
  await partieContreUnBot(page, { lancer: false });

  await expect(barre(page).getByRole("button", { name: /^Retour vers/ })).toHaveCount(0);
  const menu = barre(page).getByRole("button", { name: "Aller au menu principal" });
  await expect(menu).toBeVisible();

  await menu.click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "Continuer à jouer" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Salon" })).toBeVisible();
});

test("le menu de pause s'ouvre à Échap et se referme", async ({ page }) => {
  await seConnecter(page);
  await page.keyboard.press("Escape");
  const pause = page.getByRole("dialog");
  await expect(pause).toBeVisible();
  await pause.getByRole("button", { name: "Reprendre" }).click();
  await expect(pause).toHaveCount(0);
});

/**
 * La roue crantée de la barre système ouvre les options, sur tous les écrans —
 * en partie comprise. La fenêtre se referme par sa croix, en haut à droite,
 * ou d'un clic à côté (Pierre, le 1er novembre 2026).
 */
test("la roue crantée ouvre les options, que la croix ou un clic à côté referment", async ({ page }) => {
  await seConnecter(page);
  const roue = page.getByRole("button", { name: "Ouvrir les options" });
  const options = page.getByRole("dialog", { name: "Options" });

  await roue.click();
  await expect(options).toBeVisible();
  await options.getByRole("button", { name: "Fermer les options" }).click();
  await expect(options).toHaveCount(0);

  await roue.click();
  await expect(options).toBeVisible();
  // Un clic dans le voile, loin de la fenêtre.
  await page.mouse.click(8, 400);
  await expect(options).toHaveCount(0);

  // Échap aussi : ouvertes sans pause derrière, elles ne ramènent pas à une pause.
  await roue.click();
  await expect(options).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // En partie, la roue est toujours là.
  await partieContreUnBot(page);
  await expect(page.getByTestId("proposition").first()).toBeVisible({ timeout: 40_000 });
  await roue.click();
  await expect(options).toBeVisible();
});

/**
 * La fenêtre des options garde sa taille d'un onglet à l'autre : elle prenait
 * la hauteur de la rubrique ouverte, et sautait à chaque clic (Pierre, le
 * 13 décembre 2026). C'est son contenu qui défile.
 */
test("la fenêtre des options ne change pas de taille d'un onglet à l'autre", async ({ page }) => {
  await seConnecter(page);
  await page.getByRole("button", { name: "Ouvrir les options" }).click();
  const fenetre = page.locator("[data-fenetre-options]");
  await expect(fenetre).toBeVisible();
  const hauteurs: number[] = [];
  for (const rubrique of ["Audio", "Apparence", "Accessibilité"]) {
    await fenetre.getByRole("group").getByRole("button", { name: rubrique }).click();
    hauteurs.push(Math.round((await fenetre.boundingBox())!.height));
  }
  expect(new Set(hauteurs).size, `hauteurs : ${hauteurs.join(", ")}`).toBe(1);
});

test("on joue sans compte, avec un pseudo seul", async ({ page }) => {
  // Ce que trouve qui arrive de l'accueil public : pas d'inscription, un
  // pseudo suffit (9 décembre 2026). Une session d'invité, donc sans debug.
  await seConnecter(page, "Camille", "invite");
  await expect(page.getByText(/Bienvenue, Camille/i)).toBeVisible();
  await expect(page.locator('a[href="/debug"]')).toHaveCount(0);
});

test("le mode debug est fermé au compte de démonstration", async ({ page }) => {
  // La garde est côté serveur : masquer l'entrée du menu ne ferme pas une
  // adresse, et c'est l'adresse qu'on essaie ici.
  await seConnecter(page);
  await expect(page.locator('a[href="/debug"]')).toHaveCount(0);
  await aller(page, "/debug");
  // Le 404 du jeu, et non l'administration et son menu.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Sections du debug" })).toHaveCount(0);
});

test("le mode debug s'ouvre à un compte nommé", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  const demandes: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname === "/debug") demandes.push(r.url());
  });
  await page.locator('a[href="/debug"]').click();
  // L'onglet d'accueil est le Tableau de bord depuis le 14 décembre 2026
  // (la Surveillance l'était depuis le 4), dans le cadre de l'administration :
  // sa barre latérale, et rien des coins du jeu.
  await expect(page.locator("[data-tableau-de-bord]")).toBeVisible();
  const sections = page.getByRole("navigation", { name: "Sections du debug" });
  await expect(sections).toBeVisible();
  await expect(page.getByRole("button", { name: /Un retour/ })).toHaveCount(0);
  // Ses liens ne préchargent rien : chaque page d'ici coûte des secondes de
  // calcul, et une ouverture en lançait une douzaine (20 décembre 2026).
  await page.waitForLoadState("networkidle");
  expect(demandes).toHaveLength(1);

  // Les onglets vivent dans l'adresse : une vue se partage d'un lien.
  // Le corpus est la vue par défaut du Contenu — « Questions » dans le menu ;
  // les astuces et les dessins ont leur entrée.
  await sections.getByRole("link", { name: "Questions" }).click();
  await expect(page).toHaveURL(/onglet=contenu/);
  await expect(page.getByRole("heading", { name: "Corpus" })).toBeVisible();
  // Les chiffres des parties ont quitté le Corpus pour Système le 5 octobre
  // 2026 : la page ne garde que le corpus et sa fouille.
  await expect(page.getByRole("heading", { name: "Les questions" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Parties" })).toHaveCount(0);

  // La fouille vit sous les chiffres, dans la même section : on lit « douze
  // vérifiées sans astuce », et on veut les douze sans changer d'écran.
  await expect(page.getByPlaceholder(/Chercher dans l'énoncé/)).toBeVisible();

  // Ce que les lots laissent pas sûr a son filtre. Le corpus semé des parcours
  // ne porte aucune question des lots : branché, le filtre n'en montre
  // aucune ; perdu en route, il montrerait tout le corpus.
  await page.getByRole("link", { name: /^pas sûres/ }).click();
  await expect(page).toHaveURL(/doute=pas-sures/);
  await expect(page.getByText("0 question", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Vérifiées sans astuce" }).click();
  await expect(page).toHaveURL(/statut=sans-astuce/);

  // Les Outils : le brouilleur de réseau, la manette, un autocollant à
  // décoller. « Éprouver » est parti le 4 décembre 2026.
  await sections.getByRole("link", { name: "Outils" }).click();
  await expect(page).toHaveURL(/onglet=outils/);
  await expect(page.getByRole("heading", { name: "Réseau" })).toBeVisible();
  await expect(page.locator('[data-bloc="stickers"]')).toBeVisible();

  // Une question se joue depuis sa fiche : le seul chemin pour la voir rendue
  // en jeu sans attendre qu'elle tombe au tirage.
  await page.getByRole("navigation", { name: "Sections du debug" }).getByRole("link", { name: "Questions" }).click();
  const fiche = page.locator("details").first();
  await fiche.click();
  await fiche.getByRole("button", { name: "Jouer cette question" }).click();
  // En Entraînement depuis le retrait du duel : la question s'ouvre seule,
  // hors des statistiques.
  await expect(page).toHaveURL(/\/solo\/[0-9a-f-]{36}$/, { timeout: 60_000 });
  await expect(page.locator('[data-testid="proposition"]:enabled').first()).toBeVisible({ timeout: 40_000 });

});

/**
 * Retoucher une question depuis le corpus, et n'écrire que ce qui change.
 *
 * Le navigateur et la base ne voient pas un texte de la même façon : un
 * formulaire envoie ses zones de texte en CRLF, la base les garde en LF. Au
 * premier essai à la main, changer le seul niveau enregistrait aussi
 * l'explication — qui porte deux paragraphes, comme dans le vrai corpus. Le
 * parcours change donc le niveau, et rien que lui, et lit ce qui s'est écrit.
 *
 * Une question par navigateur : les deux projets jouent sur le même serveur
 * et la même base, et le second trouverait sinon la retouche déjà faite. Le
 * niveau visé dépend de celui qui est là, pour qu'un serveur réutilisé ou un
 * second essai retouche encore quelque chose.
 */
test("une question se retouche depuis le corpus, et seul ce qui change s'écrit", async ({ page }, testInfo) => {
  test.setTimeout(90_000);
  const id = testInfo.project.name === "firefox" ? "cg-sciences-q3" : "cg-histoire-q3";
  await seConnecter(page, "Pierre", "pierre");
  await aller(page, `/debug?onglet=contenu&q=${id}`);

  const fiche = page.locator("details").first();
  await expect(fiche).toContainText("question 4", { timeout: 20_000 });
  const visee = (await fiche.locator("summary").innerText()).includes("Difficile") ? "Moyen" : "Difficile";
  await fiche.click();
  await fiche.getByRole("button", { name: "Retoucher" }).click();
  await fiche.getByLabel("Niveau").selectOption({ label: visee });
  await fiche.getByRole("button", { name: "Enregistrer" }).click();

  await expect(fiche.getByRole("status")).toHaveText("Retouche enregistrée : niveau.", { timeout: 20_000 });
  await expect(fiche.locator("summary")).toContainText(visee);
  await expect(fiche.getByText(/Retouche de Pierre/).first()).toBeVisible();
});

test("un réglage d'affichage se règle et se retient", async ({ page }) => {
  // Réglage d'appareil, comme le son : il doit survivre au rechargement,
  // sinon il faudrait le reposer à chaque partie. C'était le rythme du
  // reveal, retiré des Options le 23 novembre 2026 : il ne réglait plus rien.
  await seConnecter(page);
  await page.goto("/options");
  // L'écran ouvre sur le son, qu'on vient changer bien plus souvent.
  await page.getByRole("button", { name: "Affichage" }).click();
  const masquer = page.getByRole("button", { name: /Masquer le code du salon/ });
  const avant = await masquer.getAttribute("aria-pressed");
  const apres = avant === "true" ? "false" : "true";
  await masquer.click();
  await expect(masquer).toHaveAttribute("aria-pressed", apres);
  await page.reload();
  // La rubrique ouverte ne survit pas au rechargement — le réglage, si.
  await page.getByRole("button", { name: "Affichage" }).click();
  await expect(page.getByRole("button", { name: /Masquer le code du salon/ })).toHaveAttribute("aria-pressed", apres);
  await expect(page.getByText("Rythme du reveal")).toHaveCount(0);
});

test("les options se rangent par rubriques", async ({ page }) => {
  // Une colonne de rubriques, une seule ouverte : ce qui n'est pas ouvert ne
  // doit pas être à l'écran, sinon le rangement ne range rien. Et chaque
  // rubrique doit rendre quelque chose — une entrée qui ouvre le vide ne se
  // voit qu'en cliquant dessus.
  await seConnecter(page);
  await page.goto("/options");

  const musique = page.getByRole("slider", { name: "Musique" });
  await expect(musique).toBeVisible();
  await expect(page.getByText("Menu de pause")).toHaveCount(0);

  await page.getByRole("button", { name: "Manette" }).click();
  await expect(page.getByText("Menu de pause")).toBeVisible();
  await expect(musique).toHaveCount(0);

  await page.getByRole("button", { name: "Clavier" }).click();
  await expect(page.getByText("Avancer le projecteur d'un temps")).toBeVisible();

  await page.getByRole("button", { name: "Profil" }).click();
  await expect(page.getByRole("button", { name: /Se déconnecter/ })).toBeVisible();
});

/**
 * Jouer propose trois modes, dans cet ordre précis.
 *
 * Le Duel est sorti du menu, puis a été retiré le 4 octobre 2026 : on joue à
 * deux dans le Multijoueur, et les Playoffs sont devenus un format de sa
 * configuration plutôt qu'une tuile. Ses anciennes adresses mènent au
 * Multijoueur.
 *
 * Le Battle Royale s'est trouvé une tuile entre le Multijoueur et
 * l'Entraînement — pas en tête. L'ordre compte autant que le nombre :
 * `data-gamepad-default` est posé sur la PREMIÈRE entrée de la liste, et
 * c'est elle que la manette éclaire en arrivant — poser le Royale en tête
 * aurait déplacé ce curseur depuis le Multijoueur.
 */
test("l'écran Jouer propose le Multijoueur, le Battle Royale et l'Entraînement", async ({ page }) => {
  await seConnecter(page);
  await page.goto("/jouer");
  const modes = page.getByRole("navigation", { name: "Modes de jeu" }).getByRole("link");
  await expect(modes).toHaveCount(3);
  await expect(modes.nth(0)).toHaveAttribute("href", "/multi");
  await expect(modes.nth(1)).toHaveAttribute("href", "/royale");
  await expect(modes.nth(2)).toHaveAttribute("href", "/solo");
  await expect(modes.nth(0)).toHaveAttribute("data-gamepad-default", "");
});

/**
 * L'animation d'arrivée se choisit dans Options, s'applique tout de suite, et
 * tient au rechargement — posée avant l'affichage, pas après.
 */
test("l'animation d'arrivée se choisit dans les options, et tient au rechargement", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/options");
  await page.getByRole("button", { name: "Affichage" }).click();
  const groupe = page.getByRole("group", { name: "Animation d'arrivée" });
  // Le rebond n'est pas au catalogue, le posé est choisi d'office.
  await expect(groupe.getByRole("button", { name: "Posé" })).toHaveAttribute("aria-pressed", "true");

  await groupe.getByRole("button", { name: "Coup de tampon" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-arrivee", "tampon");
  const nom = () => page.locator("[data-apercu-arrivee]").evaluate((el) => getComputedStyle(el).animationName);
  await expect.poll(nom).toBe("arrivee-tampon");

  // Au rechargement, avant toute hydratation.
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-arrivee", "tampon");
  await page.goto("/options");
  await page.getByRole("button", { name: "Affichage" }).click();
  await page.getByRole("group", { name: "Animation d'arrivée" }).getByRole("button", { name: "Aucune" }).click();
  await expect.poll(nom).toBe("none");
});
