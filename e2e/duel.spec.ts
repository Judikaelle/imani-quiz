import { expect, type Locator, test } from "@playwright/test";
import { deroulerLaCarte, duelContreLeBot, jouerJusquAuProjecteur, porteDuProjecteur, repondre, seConnecter } from "./parcours";

/**
 * Le parcours qui compte : peut-on encore jouer un duel du début à la fin ?
 *
 * Aucun test de fonction ne le dira. Une manche qui ne s'enchaîne plus, un
 * bouton devenu invisible, un projecteur qui n'arrive pas laissent toute la
 * suite au vert — c'est arrivé, et ça ne s'est vu qu'en jouant.
 */
test("un duel contre le bot se joue jusqu'au tableau des résultats", async ({ page }) => {
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);

  // Le salon. Pas de code à partager ici : contre le bot il n'y a personne à
  // qui l'envoyer, et le jeu ne l'affiche donc pas — c'est l'adversaire qu'on
  // vérifie, et le format retenu.
  await expect(page.getByText("Bot")).toBeVisible();
  await expect(page.getByText("5 questions")).toBeVisible();
  await page.getByRole("button", { name: "Je suis en place" }).click();

  // Première question : l'énoncé arrive, et le chrono avec.
  await expect(page.getByRole("progressbar", { name: "Temps restant" })).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText(/Question 1\/5/)).toBeVisible();

  await jouerJusquAuProjecteur(page);
  await page.getByRole("button", { name: "Lancer le reveal" }).click();

  // Le projecteur montre les deux réponses côte à côte, puis rend la main.
  await expect(page.getByText("La bonne réponse")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Passer au récapitulatif" }).click();

  // Le tableau des résultats : un verdict, et le détail question par question.
  await expect(page.getByRole("heading", { name: /Victoire|Défaite|Égalité/ })).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/bonnes réponses/)).toBeVisible();
});

test("l'énoncé s'installe avant que les propositions arrivent", async ({ page }) => {
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);
  await page.getByRole("button", { name: "Je suis en place" }).click();

  // Le temps de lecture : la question est à l'écran, les propositions non.
  // Les deux s'excluent dans le rendu — voir components/quiz/duel-play.tsx —
  // donc voir ce libellé prouve à lui seul qu'on n'avait rien à cliquer.
  await expect(page.getByText(/Lecture de la question|Les réponses arrivent/)).toBeVisible({ timeout: 40_000 });

  // Puis le chrono part, et avec lui les propositions.
  await expect(page.getByTestId("proposition").first()).toBeVisible({ timeout: 30_000 });
});

test("les matières se cochent dans une liste, plusieurs à la fois", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/duel");

  // Visé par son nom complet, et non par le libellé affiché : la dalle
  // « Créer un duel » écrit désormais les réglages sur elle, donc « Toutes les
  // matières » apparaît aussi dans SON nom accessible. Le sélecteur, lui,
  // s'annonce « Matières : … » — c'est ce qui le distingue.
  const bouton = page.getByRole("button", { name: /^Matières :/ });
  await expect(bouton).toBeVisible();
  await bouton.click();

  // Deux matières cochées, et le bouton les nomme toutes les deux : c'est
  // l'écart avec le pas-à-pas d'avant, qui n'en laissait choisir qu'une.
  const cases = page.getByRole("checkbox");
  await cases.nth(0).check();
  await cases.nth(1).check();
  await expect(page.getByRole("button", { name: / et / }).first()).toBeVisible();

  // Un clic à côté referme — sans quoi le menu resterait par-dessus l'écran.
  await page.getByRole("heading", { name: "Réglages de la partie" }).click();
  await expect(cases.first()).toBeHidden();
});

test("l'espace fait avancer le projecteur, sans viser de bouton", async ({ page }) => {
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);
  await page.getByRole("button", { name: "Je suis en place" }).click();
  await jouerJusquAuProjecteur(page);
  await page.getByRole("button", { name: "Lancer le reveal" }).click();

  const scene = page.locator("[data-reveal]");
  await expect(scene).toHaveAttribute("data-reveal", "en-cours", { timeout: 30_000 });

  // Une pression, un temps — et non toute la carte d'un coup : c'est le
  // déroulé qui raconte la question, l'escamoter ne laisse qu'un résultat.
  await page.keyboard.press("Space");
  await page.waitForTimeout(1500);
  await expect(scene).toHaveAttribute("data-reveal", "en-cours");

  // Les temps restants, un par pression.
  expect(await deroulerLaCarte(page)).toBeGreaterThan(0);

  // Puis l'espace passe à la carte suivante, où les temps se rejouent.
  await page.keyboard.press("Space");
  await page.waitForTimeout(1500);
  await expect(
    scene.or(page.getByRole("heading", { name: /Victoire|Défaite|Égalité/ })).first(),
  ).toBeVisible({ timeout: 20_000 });
});

test("la dernière question s'annonce avant de se dérouler", async ({ page }) => {
  // Par le mode debug plutôt qu'en jouant : la partie fabriquée fait trois
  // questions, et c'est le moyen le plus court d'arriver à la dernière — ce
  // qui est tout l'objet de ce parcours.
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=eprouver");
  await page.getByRole("button", { name: "Ouvrir le reveal" }).click();
  await page.waitForURL(/\/duel\/[0-9a-f-]+$/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Lancer le reveal" }).click();
  await expect(page.locator("[data-reveal]")).toBeVisible({ timeout: 30_000 });

  // Le sticker ne se montre pas avant l'heure.
  await expect(page.getByText("Dernière question !")).toHaveCount(0);

  // Deux cartes à passer : espace déroule, espace enchaîne. Les deux appuis
  // se suivent sans temps mort — c'est le geste d'un joueur pressé, et il
  // faisait sauter une carte entière quand le second vote partait avant que
  // le premier soit revenu du serveur.
  // Le compteur de cartes, et lui seul : « 3/3 » s'écrit aussi dans le bilan,
  // pour une matière réussie de bout en bout.
  const compteur = page.getByTestId("compteur-cartes");
  for (let i = 1; i <= 2; i++) {
    await expect(compteur).toHaveText(`${i}/3`, { timeout: 20_000 });
    await deroulerLaCarte(page);
    // Deux appuis d'affilée, comme un joueur pressé : ils faisaient sauter
    // une carte entière quand le second vote partait avant que le premier ne
    // soit revenu du serveur. Le compteur de cartes le dirait.
    await page.keyboard.press("Space");
    await page.keyboard.press("Space");
    await expect(compteur).toHaveText(`${i + 1}/3`, { timeout: 20_000 });
  }

  // .first() : le sticker est rendu trois fois — une pour la place qu'il
  // occupe, deux moitiés découpées qui se séparent quand on le décolle.
  await expect(page.getByText("Dernière question !").first()).toBeVisible({ timeout: 20_000 });
});

test("au projecteur, l'explication tient dans sa carte et laisse sa source dehors", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=eprouver");
  await page.getByRole("button", { name: "Ouvrir le reveal" }).click();
  await page.waitForURL(/\/duel\/[0-9a-f-]+$/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Lancer le reveal" }).click();

  // Un temps pour la question, un pour les réponses et le verdict.
  await expect(page.locator("[data-reveal]")).toBeVisible({ timeout: 30_000 });
  await page.keyboard.press("Space");

  const carte = page.locator(".candy-card").filter({ hasText: "LA BONNE RÉPONSE" }).first();
  await expect(carte.getByText(/Une explication de contrôle/)).toBeVisible({ timeout: 20_000 });

  // La source et son adresse restent sur l'écran « Mes erreurs », pas ici.
  await expect(carte.getByText(/Source|wikipedia\.org/)).toHaveCount(0);

  // Et rien ne sort du cadre : une adresse n'a aucune coupure où revenir à la
  // ligne, elle poussait la colonne hors de sa largeur.
  const debordement = await carte.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(debordement).toBe(0);
});

test("une question interminable ne pousse rien hors de l'écran", async ({ page }) => {
  // Le corpus en contient : des énoncés de deux lignes et des réponses de deux
  // cents caractères. Écrits au corps des réponses d'un mot, ils remplissaient
  // leur carte et poussaient le reste de l'écran sous la ligne de flottaison —
  // le décompte, notamment, qu'on ne voyait plus.
  //
  // C'est cela qu'on mesure, et non un débordement de défilement : la scène du
  // projecteur est en `overflow: hidden`, elle ne déborde jamais, elle escamote.
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=corpus");
  // La recherche vit dans l'adresse : la remplir ne suffit pas, il faut la
  // soumettre. Sans ça le parcours ouvrait la première question venue — et
  // ne prouvait rien.
  await page.getByPlaceholder(/Chercher dans l'énoncé/).fill("homéotherme");
  await page.getByPlaceholder(/Chercher dans l'énoncé/).press("Enter");
  await page.waitForURL(/q=hom/, { timeout: 20_000 });
  const fiche = page.locator("details").first();
  await expect(fiche).toContainText("homéotherme", { timeout: 20_000 });
  await fiche.click();
  await fiche.getByRole("button", { name: "Jouer cette question" }).click();
  await page.waitForURL(/\/duel\/[0-9a-f-]+/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Je suis en place" }).click();

  /**
   * Ce qu'on tolère : un pixel, et pas un de plus.
   *
   * Les boîtes se mesurent en fractions de pixel, et la colonne du projecteur
   * tombe à neuf centièmes près sur la hauteur de la fenêtre. Exiger un
   * nombre strictement positif revenait à exiger que l'arrondi tombe du bon
   * côté. Ce que ce parcours garde, c'est qu'aucun bloc ne sorte de l'écran —
   * quatorze pixels, une ligne de texte — pas la dernière décimale.
   */
  const ARRONDI = -1;

  /** Le bas de l'élément, rapporté au bas de la fenêtre. Négatif = hors champ. */
  // Une seule lecture ne suffisait pas : la question se réinstalle juste après
  // que ses propositions deviennent actives, et la dernière pouvait être
  // remplacée entre « activée » et la mesure — sa boîte valait alors `null`,
  // une fois sur deux sous Firefox. On attend qu'elle en ait une.
  const marge = async (cible: Locator) => {
    let boite = await cible.boundingBox();
    for (let essai = 0; !boite && essai < 20; essai++) {
      await page.waitForTimeout(150);
      boite = await cible.boundingBox();
    }
    if (!boite) throw new Error("élément absent");
    return (await page.evaluate(() => window.innerHeight)) - (boite.y + boite.height);
  };

  // En partie : les quatre propositions tiennent sous l'énoncé, sans qu'on ait
  // à faire défiler pour trouver la dernière.
  const propositions = page.getByTestId("proposition");
  await expect(propositions.first()).toBeEnabled({ timeout: 40_000 });
  expect(await marge(propositions.last())).toBeGreaterThan(ARRONDI);

  await propositions.first().click();
  await page.getByTestId("certitude").first().click();

  // Au projecteur, jusqu'au décompte : il doit rester visible.
  await page.getByRole("button", { name: "Lancer le reveal" }).click({ timeout: 45_000 });
  await expect(page.locator("[data-reveal]")).toBeVisible({ timeout: 30_000 });
  await deroulerLaCarte(page);
  const decompte = page.locator(".candy-card").filter({ hasText: "LE DÉCOMPTE" }).first();
  await expect(decompte).toBeVisible({ timeout: 20_000 });
  expect(await marge(decompte)).toBeGreaterThan(ARRONDI);
});

test("le journal des erreurs se rend, vide ou rempli", async ({ page }) => {
  // Volontairement indépendant du duel précédent : un parcours qui dépend de
  // ce qu'un autre a laissé derrière lui échoue pour la mauvaise raison dès
  // qu'on le joue seul.
  await seConnecter(page, "Pierre");
  await page.goto("/duel/erreurs");
  await expect(page.getByRole("heading", { name: "Mes erreurs" })).toBeVisible();
  const filtres = page.getByRole("button", { name: /^Toutes/ });
  const vide = page.getByText(/Aucune erreur pour l'instant/);
  await expect(filtres.or(vide).first()).toBeVisible();
});

test("passé le chrono, la question reste ouverte et la saignée court", async ({ page }) => {
  test.slow();
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);
  await page.getByRole("button", { name: "Je suis en place" }).click();

  // On répond à la première, puis on laisse filer la suivante.
  await repondre(page);
  await expect(page.getByText(/Question 2\/5/)).toBeVisible({ timeout: 40_000 });

  /*
   * CE PARCOURS AFFIRMAIT L'INVERSE, et c'est le jeu qui avait tort.
   *
   * Il s'appelait « le chrono ferme la question quand personne ne répond » et
   * attendait la question 3 dans les soixante secondes. Or le journal de la
   * 0.25.0 et la page « Le temps » du tuto promettent aux joueurs que la
   * question RESTE JOUABLE passé le temps imparti, et que c'est le score qui
   * paie. L'arbitre refermait le tour au chrono : on passait à la suivante à
   * la seconde exacte où la saignée aurait dû commencer à courir.
   */
  await expect(page.getByText(/la question reste ouverte/)).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText(/Question 2\/5/)).toBeVisible();

  // Et elle finit par se fermer, au bout de la grâce — sans quoi un joueur
  // parti se faire un café bloquerait l'autre pour toujours.
  await expect(page.getByText(/Question 3\/5/)).toBeVisible({ timeout: 90_000 });
});

/**
 * Une réponse qui échoue ne condamne pas la suite du duel.
 *
 * Le verrou qui empêche deux envois simultanés se levait dans le `.then` de
 * l'appel. Un rejet — coupure, serveur qui redémarre — saute le `.then` : le
 * verrou restait mis pour toute la partie, les propositions restaient
 * cliquables et ne faisaient plus rien, et le joueur pouvait encore poser une
 * certitude sur une réponse qui n'existait pas en base.
 */
test("une réponse perdue en route ne verrouille pas les suivantes", async ({ page }) => {
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);
  await page.getByRole("button", { name: "Je suis en place" }).click();
  const proposition = page.getByTestId("proposition").first();
  await expect(proposition).toBeEnabled({ timeout: 40_000 });

  // On coupe le premier envoi de réponse, et lui seul : c'est une action
  // serveur, donc un POST vers l'adresse de la page.
  let coupee = false;
  await page.route("**/duel/**", async (route) => {
    if (!coupee && route.request().method() === "POST") {
      coupee = true;
      await route.abort("failed");
      return;
    }
    await route.continue();
  });

  await proposition.click();
  await expect.poll(() => coupee, { timeout: 20_000, message: "aucun envoi n'a été coupé" }).toBe(true);

  // On change d'avis, et c'est ce changement qui prouve tout : la tuile
  // choisie se peint. Verrou resté mis, le second clic ne fait rien et c'est
  // la PREMIÈRE qui reste peinte — la certitude, elle, serait visible dans
  // les deux cas, puisqu'elle s'affiche dès le clic sans attendre le serveur.
  const autre = page.getByTestId("proposition").nth(1);
  const peinte = (l: typeof autre) => l.evaluate((e) => getComputedStyle(e).backgroundColor);
  const avant = await peinte(autre);
  await page.waitForTimeout(400);
  await autre.click();
  await expect
    .poll(() => peinte(autre), { timeout: 20_000, message: "le second choix n'a jamais été pris" })
    .not.toEqual(avant);
});

/**
 * Une salle qui n'arrive pas le dit.
 *
 * `BandeauHorsLigne` était monté SOUS la sortie anticipée qui rend l'écran de
 * chargement : tant que le premier sondage n'avait pas abouti, la bannière ne
 * pouvait pas s'afficher. Ouvrir un duel hors ligne donnait donc un écran de
 * chargement muet, pour toujours — exactement ce que cette bannière existe
 * pour nommer.
 */
test("une salle qui n'arrive pas le dit, au lieu de charger dans le vide", async ({ page }) => {
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);

  // On coupe le sondage, puis on rouvre la salle : l'état repart de zéro et
  // ne reviendra jamais.
  await page.route("**/api/duel/**", (route) => route.abort("failed"));
  await page.reload();

  await expect(page.getByText(/Connexion perdue/)).toBeVisible({ timeout: 30_000 });
});

/**
 * Un geste qui n'arrive pas se dit, au lieu de partir en rejet non géré.
 *
 * Six appels de la salle s'écrivaient `.then(poll)` sans `catch` : un rejet
 * remontait jusqu'à `unhandledrejection`, et le journal l'enregistrait sous
 * « promesse non gérée » — c'est-à-dire sans savoir ce que le joueur avait
 * tenté de faire. Le nom du geste vaut mieux que la trace d'un chunk minifié.
 */
test("un geste qui n'arrive pas est nommé dans le journal", async ({ page }) => {
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);

  const signalements: string[] = [];
  await page.route("**/api/erreur", async (route) => {
    signalements.push(JSON.parse(route.request().postData() ?? "{}").ou ?? "");
    await route.fulfill({ status: 204, body: "" });
  });
  // Le geste part en action serveur — un POST vers l'adresse de la page.
  await page.route("**/duel/**", async (route) => {
    if (route.request().method() === "POST") return route.abort("failed");
    await route.continue();
  });

  await page.getByRole("button", { name: "Je suis en place" }).click();

  await expect
    .poll(() => signalements.length, { timeout: 20_000, message: "rien n'a été signalé" })
    .toBeGreaterThan(0);
  expect(signalements, "le geste est parti en rejet non géré").not.toContain("promesse non gérée");
  expect(signalements.some((ou) => ou.includes("salle de duel"))).toBe(true);
});

/**
 * Quitter met fin au duel des DEUX joueurs, et ne se rattrape pas.
 *
 * Le bouton était un lien souligné de douze pixels, entre le compteur de
 * questions et la barre de temps, et un clic suffisait : `abandonDuel` écrit
 * « abandonné » sans réciproque, l'autre joueur perd sa partie, son projecteur
 * et son récapitulatif. Un geste manqué coûtait la partie de quelqu'un
 * d'autre.
 */
test("quitter demande confirmation avant d'emporter la partie", async ({ page }) => {
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);
  await page.getByRole("button", { name: "Je suis en place" }).click();
  await expect(page.getByTestId("proposition").first()).toBeEnabled({ timeout: 40_000 });

  await page.getByRole("button", { name: "Quitter" }).click();
  // Rien n'est encore arrivé : la question est toujours là.
  await expect(page.getByText("Ce duel a été abandonné.")).toHaveCount(0);
  await expect(page.getByTestId("proposition").first()).toBeVisible();

  // On se ravise, et la partie continue.
  await page.getByRole("button", { name: "Continuer" }).click();
  await expect(page.getByRole("button", { name: "Quitter" })).toBeVisible();
  await expect(page.getByText("Ce duel a été abandonné.")).toHaveCount(0);

  // Et le second geste, lui, va au bout.
  await page.getByRole("button", { name: "Quitter" }).click();
  await page.getByRole("button", { name: "Abandonner" }).click();
  await expect(page.getByText("Ce duel a été abandonné.")).toBeVisible({ timeout: 20_000 });
});

/**
 * Le tuto du barème, dans le salon.
 *
 * Posé là parce que c'est le seul temps mort du jeu : on attend l'adversaire,
 * on ne fait rien, et c'est juste avant que ça compte. Sa deuxième page est
 * celle qui justifie l'écran — l'échelle de certitude est asymétrique, et rien
 * dans le jeu ne le disait.
 */
test("le salon explique comment on marque des points", async ({ page }) => {
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);

  await page.getByRole("button", { name: /Comment on marque des points/ }).click();
  const fenetre = page.getByRole("dialog");
  await expect(fenetre.getByRole("heading", { name: "Le barème" })).toBeVisible();

  // La page qui compte : les deux colonnes, et le pire cas chiffré.
  await fenetre.getByRole("button", { name: /Suivant/ }).click();
  await expect(fenetre.getByRole("heading", { name: "Ta certitude" })).toBeVisible();
  // « Les yeux fermés » est aussi le nom du cran dans le libellé de sa ligne :
  // on vise le titre, qui est le seul en gras.
  await expect(fenetre.getByText("Les yeux fermés").first()).toBeVisible();
  await expect(fenetre.getByText(/Raté, la question vaut 0\./)).toBeVisible();

  await fenetre.getByRole("button", { name: /Suivant/ }).click();
  await expect(fenetre.getByRole("heading", { name: "Le temps" })).toBeVisible();
  await fenetre.getByRole("button", { name: /J'ai compris/ }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Et le salon est toujours jouable derrière.
  await expect(page.getByRole("button", { name: "Je suis en place" })).toBeVisible();
});

/**
 * Le projecteur enchaîne ses cartes tout seul.
 *
 * Dix questions, c'est neuf fois « Question suivante » pour voir une séquence
 * qui se déroule déjà toute seule entre deux clics. La bascule « Auto » les
 * enchaîne — et la dernière carte garde son clic, parce que « Voir le
 * résultat » emmène les deux joueurs au récapitulatif.
 */
test("le projecteur enchaîne ses cartes quand on le lui demande", async ({ page }) => {
  // Ce parcours joue cinq questions PUIS regarde cinq cartes se dérouler sans
  // toucher à rien : il est structurellement plus long que les autres, et il a
  // expiré à 4/5 le jour où la machine travaillait ailleurs. On le dit, plutôt
  // que de raboter ce qu'il vérifie.
  test.slow();
  // Au rythme « Rapide » : cinq cartes au rythme normal frôlent les deux
  // minutes et demie d'un test, et c'est ce qui l'a fait expirer à 4/5 le
  // jour où la machine travaillait ailleurs. Ce qu'on vérifie — l'enchaînement
  // sans un clic — ne dépend pas de la vitesse.
  await page.addInitScript(() => {
    try {
      localStorage.setItem("duel-tempo", "rapide");
    } catch {
      /* stockage refusé : le parcours joue au rythme normal, et prend son temps */
    }
  });
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);
  await page.getByRole("button", { name: "Je suis en place" }).click();
  await jouerJusquAuProjecteur(page, 5);
  await porteDuProjecteur(page).click();

  const compteur = page.getByTestId("compteur-cartes");
  await expect(compteur).toHaveText("1/5", { timeout: 30_000 });

  // Le seul geste de tout le parcours : allumer la bascule.
  await page.getByRole("button", { name: "Auto" }).click();
  await expect(page.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "true");

  // Puis plus rien : les cartes s'enchaînent sans qu'on touche à l'écran.
  await expect(compteur).toHaveText("5/5", { timeout: 120_000 });
  await expect(page.getByRole("button", { name: "Voir le résultat" })).toBeVisible({ timeout: 30_000 });

  // La dernière, elle, attend toujours une main.
  await page.waitForTimeout(4_000);
  await expect(page.getByRole("heading", { name: /Victoire|Défaite|Égalité/ })).toHaveCount(0);
});

/**
 * Les fenêtres se referment par une croix, et le jeu se tient en haut.
 *
 * Une croix dans un coin se cherche du regard toujours au même endroit ; un
 * bouton « Fermer » écrit en toutes lettres se lit, donc se confond avec les
 * autres boutons de la fenêtre, qui eux demandent une décision.
 *
 * Le centrage vertical, lui, a été essayé le 18 septembre et retiré le 21 :
 * en jeu, l'œil part chercher la question là où elle était à la manche
 * précédente, et elle avait bougé — la hauteur du bloc change avec la longueur
 * de l'énoncé et le nombre de propositions. Ce parcours gardait le centrage ;
 * il garde maintenant son contraire.
 */
test("les fenêtres se ferment par une croix, et le jeu commence en haut", async ({ page }) => {
  await seConnecter(page, "Pierre");
  await duelContreLeBot(page);

  await page.getByRole("button", { name: /Comment on marque des points/ }).click();
  const fenetre = page.getByRole("dialog");
  await expect(fenetre.getByRole("button", { name: "Fermer" })).toBeVisible();
  // Nulle part le mot écrit : c'est la croix qui referme.
  await expect(fenetre.getByText("Fermer", { exact: true })).toHaveCount(0);
  await fenetre.getByRole("button", { name: "Fermer" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Je suis en place" }).click();
  await expect(page.getByTestId("proposition").first()).toBeEnabled({ timeout: 40_000 });

  // Le contenu commence en haut : le vide est SOUS le bloc, pas réparti.
  const bloc = page.locator('[role="progressbar"]').locator("..");
  const boite = (await bloc.boundingBox())!;
  const hauteur = await page.evaluate(() => window.innerHeight);
  const dessus = boite.y;
  expect(dessus, `${Math.round(dessus)} px au-dessus du bloc`).toBeLessThan(hauteur * 0.25);
});

/**
 * L'énoncé qui s'écrit tient sa place dès la première lettre.
 *
 * Le paragraphe grandissait d'une ligne à trois au fil de la frappe, ce qui
 * remettait en page tout ce qui l'entourait soixante fois par seconde —
 * Firefox a fini par tuer le script en pleine hydratation : cinq minutes
 * d'attente là où il en fallait quarante secondes. La place réservée tient
 * aussi la tête de lecture, qui se poserait autrement sur une ligne qui bouge.
 *
 * Ce qui tient la boîte est la fin de l'énoncé, rendue invisible mais
 * présente. C'est elle qu'on vérifie ici, sur la question la plus longue du
 * corpus : une question d'une ligne ne prouverait rien, et mesurer une hauteur
 * pendant une animation d'entrée mesure l'animation.
 */
test("l'énoncé garde sa place pendant qu'il s'écrit", async ({ page }) => {
  await seConnecter(page, "Pierre", "pierre");
  await page.goto("/debug?onglet=corpus");
  await page.getByPlaceholder(/Chercher dans l'énoncé/).fill("homéotherme");
  await page.getByPlaceholder(/Chercher dans l'énoncé/).press("Enter");
  await page.waitForURL(/q=hom/, { timeout: 20_000 });
  const fiche = page.locator("details").first();
  await expect(fiche).toContainText("homéotherme", { timeout: 20_000 });
  await fiche.click();
  await fiche.getByRole("button", { name: "Jouer cette question" }).click();
  await page.waitForURL(/\/duel\/[0-9a-f-]+/, { timeout: 60_000 });
  await page.getByRole("button", { name: "Je suis en place" }).click();

  const carte = page.locator(".duel-drop.candy-card").first();
  await expect(carte).toBeVisible({ timeout: 40_000 });

  // Pendant la frappe : ce qui reste à écrire est déjà dans la page, invisible.
  const reste = carte.locator('span[style*="visibility: hidden"]');
  await expect(reste).toHaveCount(1);
  const cache = (await reste.textContent()) ?? "";
  expect(cache.length, "la fin de l'énoncé n'est pas réservée").toBeGreaterThan(40);

  // Et la tête de lecture est posée AVANT cette queue, donc contre la dernière
  // lettre écrite. Rendue après, elle se retrouvait à la fin de la boîte
  // réservée — c'est-à-dire deux ou trois lignes plus loin que ce qui
  // s'écrivait, ce qu'on voit tout de suite et qu'aucun test ne voyait.
  const ordre = await carte.evaluate((el) => {
    const enfants = [...el.querySelectorAll("span")];
    const tete = enfants.findIndex((n) => n.classList.contains("duel-tete"));
    const queue = enfants.findIndex((n) => (n as HTMLElement).style.visibility === "hidden");
    return { tete, queue };
  });
  expect(ordre.tete, "pas de tête de lecture").toBeGreaterThanOrEqual(0);
  expect(ordre.queue, "pas de queue réservée").toBeGreaterThanOrEqual(0);
  expect(ordre.tete, "la tête de lecture suit la queue au lieu de la précéder").toBeLessThan(ordre.queue);

  // Une fois tout écrit, il n'y a plus rien à réserver.
  await expect(page.getByTestId("proposition").first()).toBeEnabled({ timeout: 40_000 });
  await expect(reste).toHaveCount(0);
});
