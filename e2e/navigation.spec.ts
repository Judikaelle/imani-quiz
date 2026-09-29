import { expect, test } from "@playwright/test";
import { aller, duelContreLeBot, seConnecter } from "./parcours";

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
  await duelContreLeBot(page);
  // La partie n'a pas commencé, mais le salon compte déjà comme une partie :
  // le quitter l'abandonne. Seul le menu s'affiche donc.
  await expect(barre(page).getByRole("button", { name: "Aller au menu principal" })).toBeVisible();
});

test("pendant une partie, le retour disparaît et le menu demande confirmation", async ({ page }) => {
  await seConnecter(page);
  await duelContreLeBot(page);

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

test("le mode debug est fermé au compte de démonstration", async ({ page }) => {
  // La garde est côté serveur : masquer l'entrée du menu ne ferme pas une
  // adresse, et c'est l'adresse qu'on essaie ici.
  await seConnecter(page);
  await expect(page.locator('a[href="/debug"]')).toHaveCount(0);
  await aller(page, "/debug");
  await expect(page.getByRole("heading", { name: "Debug" })).toHaveCount(0);
});

test("le mode debug s'ouvre à un compte nommé", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.locator('a[href="/debug"]').click();
  await expect(page.getByRole("heading", { level: 1, name: "Debug" })).toBeVisible();
  // L'onglet d'accueil, c'est le banc d'essai : c'est là qu'on passe ses
  // soirées, et le corpus ne paie ses requêtes que si on l'ouvre.
  await expect(page.getByRole("button", { name: "Blocs" })).toBeVisible();

  const sections = page.getByRole("navigation", { name: "Sections du debug" });

  // Les onglets vivent dans l'adresse : une vue se partage d'un lien.
  await sections.getByRole("link", { name: "Corpus" }).click();
  await expect(page).toHaveURL(/onglet=corpus/);
  await expect(page.getByRole("heading", { name: "Corpus" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Parties" })).toBeVisible();

  // La fouille vit sous les chiffres, dans la même section : on lit « douze
  // vérifiées sans astuce », et on veut les douze sans changer d'écran.
  await expect(page.getByPlaceholder(/Chercher dans l'énoncé/)).toBeVisible();
  await page.getByRole("link", { name: "Vérifiées sans astuce" }).click();
  await expect(page).toHaveURL(/statut=sans-astuce/);

  // Le contrôle élément par élément vit dans « Éprouver », avec le reste de
  // ce qu'on monte pour regarder : une partie fabriquée, un match, un barème.
  await sections.getByRole("link", { name: "Éprouver" }).click();
  // Un outil à la fois : la section s'ouvre sur la partie fabriquée, et les
  // pièces se demandent.
  await page.getByRole("link", { name: "Les pièces du reveal" }).click();
  await expect(page.getByRole("button", { name: "la-chatte" })).toBeVisible();
  await page.getByRole("button", { name: "double-faute" }).click();
  await expect(page.getByText(/sticker « /)).toBeVisible();
  // Et les pièces du reveal se rejouent chacune de son côté.
  await expect(page.getByRole("heading", { name: "La course des temps" })).toBeVisible();

  // Une question se joue depuis sa fiche : le seul chemin pour la voir rendue
  // en jeu sans attendre qu'elle tombe au tirage.
  await page.getByRole("navigation", { name: "Sections du debug" }).getByRole("link", { name: "Corpus" }).click();
  const fiche = page.locator("details").first();
  await fiche.click();
  await fiche.getByRole("button", { name: "Jouer cette question" }).click();
  // `?debug=1` : jouer une question depuis le debug allume le chrono de mise
  // au point, puisque c'est pour l'observer qu'on vient d'ici.
  await expect(page).toHaveURL(/\/duel\/[0-9a-f-]{36}\?debug=1$/);
  await expect(page.getByRole("heading", { name: "Salon" })).toBeVisible({ timeout: 30_000 });
  // Le chrono n'apparaît qu'une fois la question à l'écran — il n'a rien à
  // chronométrer dans le salon.
  await page.getByRole("button", { name: "Je suis en place" }).click();
  await expect(page.getByText(/chrono · debug/)).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText("clic proposition")).toBeVisible();

  await aller(page, "/debug?onglet=eprouver&outil=playoffs");
  // Le vrai résumé de match, dont on décide l'issue manche par manche.
  await expect(page.getByRole("button", { name: /^Manche 1/ })).toBeVisible();
  await expect(page.getByText(/verdict : /)).toBeVisible();

  // Le barème est un outil de la même section : il calcule avec la vraie
  // fonction du jeu, et une réponse instantanée en série vaut plus que zéro.
  await page.getByRole("link", { name: "Le barème" }).click();
  await expect(page.getByText("points pour cette réponse")).toBeVisible();
});

test("le debug ouvre aussi le récapitulatif, sans traverser le projecteur", async ({ page }) => {
  // Le pendant du parcours ci-dessous : l'écran de fin se regarde souvent, et
  // le traverser à chaque essai coûtait une minute pour trois secondes.
  await seConnecter(page, "Pierre", "pierre");

  // La première demande des résultats échoue, et c'est voulu. Un duel ouvert
  // directement sur son récapitulatif n'a plus rien à sonder : le sondage
  // s'arrêtait aussitôt, et c'est lui qui relance une demande échouée — une
  // seule erreur passagère laissait l'écran en chargement pour toujours. Il
  // attend maintenant les résultats avant de s'arrêter, comme au Multijoueur.
  let premiere = true;
  await page.route(/\/api\/duel\/[^/?]+\?resultats=1$/, async (route) => {
    if (!premiere) return route.continue();
    premiere = false;
    await route.fulfill({ status: 500, body: "" });
  });

  await aller(page, "/debug?onglet=eprouver");
  await page.getByRole("button", { name: "Ouvrir le récapitulatif" }).click();
  await page.waitForURL(/\/duel\/[0-9a-f-]+\?recap=1$/, { timeout: 60_000 });
  await expect(page.getByRole("heading", { name: /Victoire|Défaite|Égalité/ })).toBeVisible({ timeout: 30_000 });
  // Le projecteur n'a pas été proposé : c'est tout l'objet du raccourci.
  await expect(page.getByRole("button", { name: "Lancer le reveal" })).toHaveCount(0);
});

test("le debug fabrique une partie et ouvre son vrai reveal", async ({ page }) => {
  // La promesse du panneau est qu'on tombe sur le *vrai* écran, pas sur une
  // maquette. Ce parcours la vérifie en suivant la redirection : une partie
  // écrite dans les mêmes tables qu'une vraie doit s'ouvrir sur /duel/…, et
  // son projecteur doit se lancer comme celui d'une partie jouée.
  await seConnecter(page, "Pierre", "pierre");
  await aller(page, "/debug?onglet=eprouver");
  await expect(page.getByRole("heading", { name: "Une partie fabriquée" })).toBeVisible();

  await page.getByRole("button", { name: "🎲 Randomiser" }).click();
  await page.getByRole("button", { name: "Ouvrir le reveal" }).click();

  await page.waitForURL(/\/duel\/[0-9a-f-]+$/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Lancer le reveal" }).click();
  await expect(page.getByText("La bonne réponse")).toBeVisible({ timeout: 40_000 });
});

test("le rythme du reveal se règle et se retient", async ({ page }) => {
  // Réglage d'appareil, comme le son : il doit survivre au rechargement,
  // sinon il faudrait le reposer à chaque partie.
  await seConnecter(page);
  await page.goto("/options");
  // Le rythme vit dans Affichage : l'écran ouvre sur le son, qu'on vient
  // changer bien plus souvent.
  await page.getByRole("button", { name: "Affichage" }).click();
  await expect(page.getByRole("heading", { name: "Rythme du reveal" }).or(page.getByText("Rythme du reveal"))).toBeVisible();
  const rapide = page.getByRole("button", { name: "Rapide" });
  await rapide.click();
  await expect(rapide).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  // La rubrique ouverte ne survit pas au rechargement — le réglage, si.
  await page.getByRole("button", { name: "Affichage" }).click();
  await expect(page.getByRole("button", { name: "Rapide" })).toHaveAttribute("aria-pressed", "true");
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
 * Le Duel sort du menu : on joue à deux dans le Multijoueur, et les Playoffs
 * sont devenus un format de sa configuration plutôt qu'une tuile. Les deux
 * écrans restent servis et joignables par adresse directe — `npm run e2e:duel`
 * continue de les rejouer — mais rien n'y mène plus depuis le jeu.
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
