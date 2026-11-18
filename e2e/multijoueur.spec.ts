import { expect, type Page, test } from "@playwright/test";
import { compteurDeQuestion, cran, jouerJusquAuProjecteur, ouvrirUnSalon, partieContreUnBot, rejoindreAuCode, repondreSansAttendre, seConnecter } from "./parcours";

/**
 * Une partie à trois, du salon au classement.
 *
 * Trois choses qu'aucun test de fonction ne montre à l'écran : on entre par
 * le code comme par « le dernier salon », seul l'hôte lance, et quelqu'un qui
 * quitte en route ne retient plus personne — les deux autres enchaînent sans
 * attendre la grâce de quarante-cinq secondes, qui ferait expirer le parcours.
 */
test("trois joueurs, un départ en route, le projecteur, et un classement pour tous", async ({ browser }) => {
  test.setTimeout(240_000);
  const contextes = await Promise.all([browser.newContext(), browser.newContext(), browser.newContext()]);
  const [a, b, c] = await Promise.all(contextes.map((ctx) => ctx.newPage()));

  await seConnecter(a, "Pierre", "pierre");
  await seConnecter(b, "Tony", "tony");
  await seConnecter(c);

  // L'entrée est au menu Jouer : Multijoueur ouvre d'emblée un salon, où la
  // partie se règle — la configuration s'y est fondue le 30 octobre 2026.
  await a.goto("/jouer");
  await a.getByRole("link", { name: /Multijoueur/ }).click();
  await expect(a.getByRole("heading", { name: /Salon/ })).toBeVisible({ timeout: 30_000 });
  await cran(a, "Questions", "5").click();

  // Seul, l'hôte ne peut pas lancer.
  await expect(a.getByRole("button", { name: /deuxième personne/ })).toBeDisabled();

  // Quitter le salon quand on l'a ouvert le ferme pour tout le monde — et la
  // confirmation le dit, au lieu d'annoncer que la partie continuera.
  await a.getByRole("button", { name: "Aller au menu principal" }).click();
  await expect(a.getByText(/Le salon fermera/)).toBeVisible();
  await a.getByRole("button", { name: "Continuer à jouer" }).click();
  const code = (await a.locator(".duel-wobble").textContent())?.trim() ?? "";
  expect(code).toMatch(/^[A-Z0-9]{5}$/);

  // Avec le code, comme la troisième. Sans code, Tony prenait « le dernier
  // salon qui attend » — et l'autre moteur, qui joue ce fichier au même
  // moment sous le même hôte, en ouvre : il pouvait atterrir chez lui. Le
  // chemin sans code se vérifie contre une vraie base, dans
  // lib/multi/salle-jeu.test.ts.
  await rejoindreAuCode(b, code);
  await expect(b.getByRole("heading", { name: /Salon/ })).toBeVisible({ timeout: 30_000 });
  // Avec le code.
  await rejoindreAuCode(c, code);
  await expect(c.getByRole("heading", { name: /Salon/ })).toBeVisible({ timeout: 30_000 });

  // Les invités attendent l'hôte ; ils n'ont pas de bouton pour lancer, et
  // lisent les réglages sans pouvoir les toucher.
  await expect(b.getByText(/lance la partie quand tout le monde est là/)).toBeVisible();
  await expect(b.getByRole("button", { name: "Lancer la partie" })).toHaveCount(0);
  await expect(b.getByText(/Réglée par Pierre/)).toBeVisible();
  await expect(b.getByRole("radiogroup", { name: "Questions" })).toHaveCount(0);
  await expect(a.getByText("3/8 joueurs")).toBeVisible({ timeout: 20_000 });
  await a.getByRole("button", { name: "Lancer la partie" }).click();

  // Première question, à trois.
  await Promise.all([repondreSansAttendre(a), repondreSansAttendre(b), repondreSansAttendre(c)]);
  await expect(compteurDeQuestion(a)).toHaveAttribute("data-question", "2", { timeout: 45_000 });

  // Le troisième s'en va — par le bouton d'accueil et sa confirmation : il
  // n'y a plus de « Quitter » dans l'en-tête de la question depuis le
  // 10 octobre 2026. Les deux autres ne l'attendent plus.
  const salleDeC = c.url();
  await c.getByRole("button", { name: "Aller au menu principal" }).click();
  await expect(c.getByText("Quitter la partie ?")).toBeVisible();
  await c.getByRole("button", { name: "Quitter", exact: true }).click();
  await expect(c).toHaveURL(/\/$/, { timeout: 20_000 });
  await c.goto(salleDeC);
  await expect(c.getByText("Tu as quitté cette partie.")).toBeVisible({ timeout: 20_000 });

  for (let tour = 2; tour <= 5; tour++) {
    await Promise.all([repondreSansAttendre(a), repondreSansAttendre(b)]);
    // Bien avant la grâce : 45 s la ferait passer d'elle-même.
    if (tour < 5) await expect(a.getByText(`Question ${tour + 1}/5`)).toBeVisible({ timeout: 20_000 });
  }

  // Le projecteur s'allume chez les deux, sur la première question : les
  // figures descendent sur les tuiles, puis le verdict. À trois — le parti
  // compte, ses réponses données restent à l'écran —, l'Arène : un siège
  // chacun sur l'hémicycle (lib/multi/reveal.ts, `formatDuProjecteur`).
  for (const page of [a, b] as Page[]) {
    await expect(page.locator('[data-reveal-multi][data-format="arene"]')).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Question 1/5")).toBeVisible();
    await expect(page.locator("[data-tuile][data-verdict=juste]").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("[data-arene] [data-siege]")).toHaveCount(3);
    // Le classement est déjà là, à côté des tuiles : il ne quitte plus l'écran (1er novembre 2026).
    await expect(page.locator("[data-classement-en-direct] [data-ligne]")).toHaveCount(3);
  }

  // L'invité ne mène pas : il le voit dit, sans bouton pour avancer.
  await expect(b.getByText(/Pierre mène le projecteur/)).toBeVisible();
  await expect(b.getByRole("button", { name: "Question suivante" })).toHaveCount(0);
  await expect(b.locator("[data-reveal-auto]")).toHaveCount(0);
  // L'hôte a sa bascule « Auto » contre « Question suivante », allumée par
  // défaut : le projecteur enchaînait déjà tout seul, elle sert à le couper.
  await expect(a.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "true");

  // La première question a toujours son sticker : une hécatombe, un carton
  // plein, la seule bonne réponse — il colle à sa carte, dans la place
  // qu'elle lui garde —, ou, à deux bonnes réponses, un éclair : celui-là se
  // gagne dans la bataille au temps, et se colle sur le couloir de la plus
  // vive (1er novembre 2026).
  await expect(a.locator("[data-reveal-multi] [data-creneau] [data-sticker], [data-bataille] [data-couloir] [data-sticker]").first()).toBeVisible({
    timeout: 30_000,
  });

  // L'hôte avance, et les deux écrans suivent.
  await a.getByRole("button", { name: "Question suivante" }).click();
  await expect(a.getByText("Question 2/5")).toBeVisible({ timeout: 20_000 });
  await expect(b.getByText("Question 2/5")).toBeVisible({ timeout: 20_000 });

  // Sa carte partie, il reste — sans rien cacher. Il restait à sa place et se
  // posait sur l'écran suivant (11 octobre 2026). Depuis que le classement
  // reste à côté des tuiles (1er novembre 2026), le projecteur prend toute la
  // largeur, marges comprises : le sticker va dans la pile de la barre du
  // haut, entre ses deux coins, dans les 64 premiers pixels. Les autres écrans
  // le rangent toujours dans une marge.
  const dansLaPile = a.locator("[data-planche]:not([data-marges]) [data-dans-la-pile]");
  await expect(dansLaPile.first()).toBeAttached({ timeout: 10_000 });
  await expect(a.locator("[data-planche][data-marges]")).toHaveCount(0);
  await expect(async () => {
    for (const sticker of await dansLaPile.all()) {
      const boite = (await sticker.boundingBox())!;
      expect(boite.y).toBeLessThan(64);
    }
  }).toPass({ timeout: 5_000 });

  // Passer au classement ne vaut que pour soi : l'hôte reste au projecteur.
  await b.getByRole("button", { name: "Passer au classement" }).click();
  await expect(b.getByRole("table", { name: "Classement complet" })).toBeVisible({ timeout: 20_000 });
  await expect(a.locator("[data-reveal-multi]")).toBeVisible();
  await a.getByRole("button", { name: "Passer au classement" }).click();

  // Le classement, chez les deux qui ont fini, avec les trois joueurs — et le
  // cahier de classe, une case par joueur et par question.
  for (const page of [a, b] as Page[]) {
    await expect(page.getByRole("table", { name: "Classement complet" })).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("[data-classement]")).toHaveCount(3);
    await expect(page.getByText("(a quitté)")).toBeVisible();
    await expect(page.locator("[data-case]")).toHaveCount(15);
  }

  // Ses autocollants l'ont suivi jusqu'au classement — où, le projecteur
  // parti, ils retrouvent les marges ; ils ne le suivent pas au menu, où ils
  // couvraient l'accueil de part et d'autre (30 octobre 2026).
  await expect(a.locator("[data-planche][data-marges] [data-en-marge]").first()).toBeAttached();
  await a.getByRole("button", { name: "Aller au menu principal" }).click();
  await expect(a).toHaveURL(/\/$/, { timeout: 20_000 });
  await expect(a.getByRole("link", { name: "Historique" })).toBeVisible();
  await expect(a.locator("[data-planche] [data-en-marge], [data-planche] [data-dans-la-pile]")).toHaveCount(0);

  await Promise.all(contextes.map((ctx) => ctx.close()));
});

/**
 * Des bots à la création laissent de la place — quelqu'un peut encore
 * rejoindre, avant que l'hôte ne lance.
 *
 * Régression du 23 septembre 2026 : un premier essai faisait démarrer la
 * partie toute seule dès qu'un bot était choisi à la création, dans l'idée
 * que c'était toujours assez pour jouer. Vrai, mais ça fermait la porte à
 * qui arrivait ensuite — la table restait ouverte à l'écran, mais plus
 * personne n'y entrait jamais. Choisir des bots à la création n'est donc
 * qu'un réglage de la table : ça ne lance rien. Le départ reste un geste du
 * salon, au moment choisi par l'hôte.
 */
test("des bots à la création n'empêchent pas quelqu'un de rejoindre ensuite", async ({ browser }) => {
  test.setTimeout(120_000);
  const [hoteCtx, inviteCtx] = await Promise.all([browser.newContext(), browser.newContext()]);
  const [hote, invite] = await Promise.all([hoteCtx.newPage(), inviteCtx.newPage()]);

  await seConnecter(hote, "Pierre", "pierre");
  await seConnecter(invite, "Tony", "tony");

  await ouvrirUnSalon(hote);
  await cran(hote, "Questions", "5").click();
  await cran(hote, "Bots à la table", "3").click();

  // Des bots à table, mais toujours au salon — et de la place pour quatre de plus.
  await expect(hote.getByText("4/8 joueurs")).toBeVisible({ timeout: 20_000 });

  const code = (await hote.locator(".duel-wobble").textContent())?.trim() ?? "";
  await rejoindreAuCode(invite, code);
  await expect(invite.getByRole("heading", { name: /Salon/ })).toBeVisible({ timeout: 30_000 });
  await expect(hote.getByText("5/8 joueurs")).toBeVisible({ timeout: 20_000 });
  await expect(hote.getByText("Tony")).toBeVisible();

  // C'est l'hôte qui décide, et lui seul — un geste au salon, pas à la création.
  await hote.getByRole("button", { name: "Lancer la partie" }).click();
  await expect(hote.getByText("Question 1/5")).toBeVisible({ timeout: 30_000 });
  await expect(invite.getByText("Question 1/5")).toBeVisible({ timeout: 30_000 });

  await Promise.all([hoteCtx.close(), inviteCtx.close()]);
});

/**
 * Seul, avec sept bots choisis à la création : la table pleine dès le salon,
 * et le projecteur à huit.
 *
 * C'est la seule façon d'avoir huit joueurs dans un parcours, et c'est à
 * huit que la mise en page du projecteur se juge. Les bots répondent à leur
 * heure, sur le sondage de l'hôte : la partie avance sans personne d'autre.
 */
test("sept bots à la création, lancée depuis le salon : le projecteur à huit", async ({ page }) => {
  test.setTimeout(240_000);
  // Le compte est nommé plutôt qu'écrit trois fois : les assertions en
  // dépendent, et un nombre en dur ne dirait plus rien le jour où il change.
  // CINQ, et pas moins : `QUESTION_COUNTS` d'une partie rapide vaut
  // [5, 10, 15, 20] — un cran à 3 n'existe pas, et le viser silencieusement
  // laissait la partie se jouer sur son défaut de dix questions.
  const QUESTIONS = 5;
  await seConnecter(page, "Pierre", "pierre");
  await ouvrirUnSalon(page);
  await cran(page, "Questions", String(QUESTIONS)).click();
  // Dix secondes plutôt que quinze : ce parcours passe l'essentiel de son
  // temps à attendre le plus lent des bots, dont l'heure de réponse est tirée
  // DANS le chrono. Le plus lent répond encore bien avant la fin, donc la
  // grâce de quarante-cinq secondes reste hors d'atteinte — on raccourcit
  // l'attente, pas la marge. Le libellé porte l'unité : « 10 s », pas « 10 ».
  await cran(page, "Temps par question", "10 s").click();
  await cran(page, "Bots à la table", "7").click();

  // La table est pleine, mais rien ne commence sans l'hôte.
  await expect(page.getByText("8/8 joueurs")).toBeVisible({ timeout: 20_000 });

  // Le classement et le récapitulatif arrivent trois secondes en retard, et
  // c'est voulu : ils sont demandés une fois la partie finie, et une réponse
  // de plus d'une seconde était jetée au tour de sondage suivant, puis
  // redemandée, puis jetée encore — le projecteur et le classement restaient
  // en chargement pour toujours. Voir components/quiz/use-resultats-de-fin.ts.
  await page.route(/\/api\/multi\/[^/?]+\?resultats=1$/, async (route) => {
    await new Promise((r) => setTimeout(r, 3_000));
    await route.continue();
  });

  await page.getByRole("button", { name: "Lancer la partie" }).click();

  for (let tour = 1; tour <= QUESTIONS; tour++) {
    await repondreSansAttendre(page);
    // Le plus lent des bots répond avant la fin du chrono : on n'attend
    // jamais la grâce de quarante-cinq secondes.
    if (tour < QUESTIONS) {
      await expect(page.getByText(`Question ${tour + 1}/${QUESTIONS}`)).toBeVisible({ timeout: 30_000 });
    }
  }

  // Le projecteur à huit : l'Arène, huit sièges sur le demi-cercle.
  await expect(page.locator('[data-reveal-multi][data-format="arene"]')).toBeVisible({ timeout: 40_000 });
  await expect(page.locator("[data-tuile][data-verdict=juste]").first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator("[data-arene] [data-joueur]")).toHaveCount(8);

  await page.getByRole("button", { name: "Passer au classement" }).click();
  await expect(page.locator("[data-classement]")).toHaveCount(8, { timeout: 20_000 });
  // Une case par joueur et par question : le cahier de classe est plein.
  await expect(page.locator("[data-case]")).toHaveCount(QUESTIONS * 8);
});

/**
 * Sans bot à la création : on atterrit dans un salon qui attend, comme avant
 * — et l'hôte y règle sa table à la main avant de lancer.
 *
 * « Lancer la partie » crée toujours la salle et s'arrête là — voir
 * lib/multi/salle.ts, creerPartie. Le salon garde donc son propre bouton du
 * même nom pour lancer une fois la table prête.
 */
test("sans bot, le salon attend — et sa tuile des bots complète la table", async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page, "Pierre", "pierre");
  await ouvrirUnSalon(page);
  await cran(page, "Questions", "5").click();
  await expect(page.getByText("1/8 joueurs")).toBeVisible();
  await expect(page.getByRole("button", { name: /deuxième personne/ })).toBeDisabled();

  // La table complétée d'un geste : la tuile des bots.
  await cran(page, "Bots à la table", "7").click();
  await expect(page.getByText("8/8 joueurs")).toBeVisible({ timeout: 20_000 });

  // Un bot de moins par sa croix, puis la tuile en remet un.
  await page.getByRole("button", { name: "Retirer 👾 Rouille" }).click();
  await expect(page.getByText("7/8 joueurs")).toBeVisible({ timeout: 20_000 });
  await cran(page, "Bots à la table", "7").click();
  await expect(page.getByText("8/8 joueurs")).toBeVisible({ timeout: 20_000 });

  // Le bouton du salon, cette fois — la table est prête, à l'hôte de lancer.
  await page.getByRole("button", { name: "Lancer la partie" }).click();

  // Pendant le « 3, 2, 1 », rien que lui : l'en-tête et la barre du chrono
  // arrivent avec la question (31 octobre 2026). Comptés d'un coup, sans la
  // reprise d'`expect`, qui finirait par les voir arriver.
  await expect(page.locator("[data-decompte]")).toBeVisible({ timeout: 30_000 });
  expect(await page.getByRole("progressbar", { name: "Temps restant" }).count()).toBe(0);
  expect(await page.getByText("Question 1/5").count()).toBe(0);
  await expect(page.getByText("Question 1/5")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("progressbar", { name: "Temps restant" })).toBeVisible();
});

/**
 * Une place libre se touche : le code pour inviter, un bot, ou un bot à
 * chaque place qui reste — demandé par Pierre le 31 octobre 2026.
 */
test("une place libre propose le code, un bot, ou de remplir la table", async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page, "Pierre", "pierre");
  await ouvrirUnSalon(page);
  await cran(page, "Questions", "5").click();
  await expect(page.getByText("1/8 joueurs")).toBeVisible();

  const places = page.getByRole("button", { name: "Place libre" });
  const bulle = page.getByRole("dialog", { name: "Place libre" });
  await expect(places).toHaveCount(7);

  // Toute la case se touche : elle s'étire à la hauteur de la place de
  // l'hôte, et le bouton ne couvrait que le haut (31 octobre 2026).
  const caseLibre = page.getByRole("list", { name: "Places du salon" }).getByRole("listitem").nth(1);
  const [boite, bouton] = await Promise.all([caseLibre.boundingBox(), places.first().boundingBox()]);
  expect(bouton!.height).toBeGreaterThanOrEqual(boite!.height - 8);

  // Échap la referme, et rend le focus à la place touchée.
  await places.first().click();
  await expect(bulle.getByRole("button", { name: "Copier le code" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(bulle).toHaveCount(0);
  await expect(places.first()).toBeFocused();

  await places.first().click();
  await bulle.getByRole("button", { name: "Ajouter un bot" }).click();
  await expect(bulle).toHaveCount(0);
  await expect(page.getByText("2/8 joueurs")).toBeVisible({ timeout: 20_000 });

  await places.last().click();
  await bulle.getByRole("button", { name: /Remplir avec des bots/ }).click();
  await expect(page.getByText("8/8 joueurs")).toBeVisible({ timeout: 20_000 });
  await expect(places).toHaveCount(0);
});

/**
 * Un défilement fini avant l'ouverture ne referme pas la bulle.
 *
 * Le navigateur n'annonce un défilement qu'à l'image suivante : la page qui
 * venait de défiler jusqu'à la place le disait après le clic, et la bulle se
 * refermait à peine ouverte. Playwright défile ainsi avant chaque clic sur
 * une place hors de l'écran — le parcours d'au-dessus échouait une fois sur
 * deux (31 octobre 2026) —, comme un joueur qui touche la place dans la
 * foulée d'un coup de molette.
 *
 * Défiler puis toucher dans la même tâche, et attendre deux images : le
 * défilement est alors annoncé bulle ouverte, à coup sûr. Sans l'arrivée des
 * places, qui les fait bouger d'elles-mêmes, et sur un écran assez bas pour
 * que la page défile.
 */
test("une place touchée juste après un défilement garde sa bulle", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 600 });
  await seConnecter(page, "Pierre", "pierre");
  await ouvrirUnSalon(page);
  await expect(page.getByText("1/8 joueurs")).toBeVisible();
  const bulle = page.getByRole("dialog", { name: "Place libre" });

  const defile = await page.evaluate(async () => {
    const deuxImages = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    window.scrollTo(0, 0);
    await deuxImages();
    window.scrollTo(0, document.documentElement.scrollHeight);
    const y = window.scrollY;
    document.querySelector<HTMLElement>('[aria-label="Place libre"]')!.click();
    await deuxImages();
    return y;
  });
  expect(defile, "la page n'a pas défilé : le parcours ne prouverait rien").toBeGreaterThan(50);
  expect(await bulle.count(), "la bulle s'est refermée sur le défilement d'avant son ouverture").toBe(1);
  await expect(bulle.getByRole("button", { name: "Copier le code" })).toBeFocused();

  // Un défilement qui éloigne la place, lui, la referme toujours.
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(bulle).toHaveCount(0);
});

/**
 * La certitude ferme la question à l'instant du clic, sans attendre le serveur.
 *
 * Le verrou ne venait que de la prop serveur `myStaked`, qui fait l'aller-retour
 * complet — `miserMulti`, puis le relevé suivant. Mesuré : 202, 203 et 204 ms
 * pendant lesquelles les propositions d'une question DÉJÀ engagée restent
 * cliquables. En recliquer une repose `pick`, ce qui remonte le panneau de
 * certitude — et `myStaked` arrive juste après et désactive ses cinq tuiles,
 * qui ne se rouvriront plus de la question.
 *
 * Chromium tombe dedans (il replace un clic en 48 ms), Firefox non (390 à
 * 930 ms) : d'où un défaut qui ne se voyait que sur un moteur. `repondre()`
 * dans parcours.ts le contourne depuis des semaines en attendant que la
 * question tourne ; `repondreSansAttendre()`, qui sert à jouer à plusieurs,
 * ne peut pas se le permettre — c'est ce qui faisait échouer les Playoffs.
 *
 * Les assertions sont prises en un coup (`isDisabled`, sans la reprise
 * automatique d'`expect`) : avec la reprise, elles finiraient par passer au
 * retour du serveur et ne verraient jamais le trou.
 */
test("la certitude verrouille la question sans attendre le serveur", async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page, "Pierre", "pierre");
  await ouvrirUnSalon(page);
  await cran(page, "Questions", "5").click();
  await cran(page, "Bots à la table", "3").click();
  await expect(page.getByText("4/8 joueurs")).toBeVisible({ timeout: 20_000 });
  await page.getByRole("button", { name: "Lancer la partie" }).click();

  const proposition = page.getByTestId("proposition").first();
  await expect(proposition).toBeEnabled({ timeout: 40_000 });
  await proposition.click();
  const certitude = page.getByTestId("certitude").first();
  await expect(certitude).toBeEnabled({ timeout: 20_000 });
  await certitude.click();

  expect(await proposition.isDisabled(), "les propositions restent cliquables sur une question engagée").toBe(true);
  expect(await certitude.isDisabled(), "la certitude se laisse recliquer après l'engagement").toBe(true);
});

/**
 * Le format se change au salon : une partie rapide devient des Playoffs.
 *
 * Les Playoffs sont une variante du Multijoueur, pas un mode : leur format
 * vit en tête des réglages, entre « partie rapide » et les trois BO. Depuis
 * que la configuration s'est fondue dans le salon (30 octobre 2026), changer
 * de format ouvre l'autre salon — deux tables distinctes en base — avec les
 * mêmes réglages et les mêmes bots, sous un autre code.
 */
test("le format se change au salon : la partie rapide devient des Playoffs", async ({ page }) => {
  test.setTimeout(120_000);
  await seConnecter(page, "Pierre", "pierre");
  await ouvrirUnSalon(page);

  // Par défaut, la partie rapide : le salon ne s'ouvre pas sur des Playoffs.
  await expect(page).toHaveURL(/\/multi\/[0-9a-f-]{36}$/);
  await cran(page, "Bots à la table", "1").click();
  await expect(page.getByText("2/8 joueurs")).toBeVisible({ timeout: 20_000 });
  const codeRapide = (await page.locator(".duel-wobble").textContent())?.trim();

  await cran(page, "Format", "BO3").click();
  await expect(page).toHaveURL(/\/multi\/match\/[^/]+$/, { timeout: 30_000 });
  await expect(page.getByRole("heading", { name: "Salon des Playoffs" })).toBeVisible({ timeout: 30_000 });
  // Le bot a suivi ; le code, lui, a changé avec la table.
  await expect(page.getByText("2/8 joueurs")).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".duel-wobble")).not.toHaveText(codeRapide ?? "");
  await cran(page, "Questions par manche", "3").click();
  await expect(page.getByRole("button", { name: "Lancer les Playoffs" })).toBeEnabled();
});

test("le tuto des points passe au-dessus de la barre système", async ({ page }) => {
  // Rendu dans le salon, en `relative z-10`, le tuto laissait la barre système
  // (z-50) et les stickers passer par-dessus son voile — et rester
  // cliquables : un clic sur Menu quittait l'écran, la fenêtre encore ouverte.
  test.setTimeout(90_000);
  await seConnecter(page);
  await ouvrirUnSalon(page);

  await page.getByRole("button", { name: /Comment on marque des points/ }).click();
  await expect(page.getByRole("dialog", { name: "Le barème" })).toBeVisible();
  const sousLeVoile = await page.evaluate(() => {
    const menu = document.querySelector('[aria-label="Aller au menu principal"]');
    if (!menu) return "pas de bouton Menu";
    const r = menu.getBoundingClientRect();
    const dessus = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return dessus?.closest('[aria-modal="true"]') ? "sous le voile" : `au-dessus : ${dessus?.outerHTML.slice(0, 80)}`;
  });
  expect(sousLeVoile).toBe("sous le voile");

  // Et le focus est entré dans la fenêtre, au lieu de rester derrière.
  await expect(page.getByRole("button", { name: "Suivant ›" })).toBeFocused();
});

/**
 * L'hôte règle la partie à même les tuiles du salon, et le réglage tient.
 *
 * Changer d'avis sur le nombre de questions ou le temps demandait de fermer le
 * salon et d'en recréer un sous un autre code ; puis une fenêtre « Modifier »
 * (14 octobre 2026). Depuis le 30 octobre, la configuration s'est fondue dans
 * le salon : chaque cran part aussitôt, et se relit au retour. Le salon n'a
 * toujours pas de « Quitter le salon » : on part par le menu de pause ou la
 * barre système.
 */
test("l'hôte règle la partie à même les tuiles du salon, et le réglage tient", async ({ page }) => {
  test.setTimeout(90_000);
  await seConnecter(page);
  await partieContreUnBot(page, { lancer: false });
  await expect(page.getByRole("button", { name: "Quitter le salon" })).toHaveCount(0);

  // Le menu de pause, ouvert au salon, ne parle plus d'un chrono qui tourne.
  await page.keyboard.press("Escape");
  const pause = page.getByRole("dialog");
  await expect(pause.getByText(/Au salon, rien ne tourne/)).toBeVisible();
  await expect(pause.getByText(/chrono continue/)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(pause).toHaveCount(0);

  await cran(page, "Questions", "10").click();
  await cran(page, "Temps par question", "20 s").click();
  // Écrit, et non seulement affiché : la page rechargée relit la partie.
  await expect(page.getByRole("radiogroup", { name: "Temps par question" }).getByRole("radio", { checked: true })).toHaveText("20 s");
  await page.waitForTimeout(1_500);
  await page.reload();
  await expect(page.getByRole("radiogroup", { name: "Questions" }).getByRole("radio", { checked: true })).toHaveText("10", { timeout: 30_000 });
  await expect(page.getByRole("radiogroup", { name: "Temps par question" }).getByRole("radio", { checked: true })).toHaveText("20 s");
});

/**
 * À deux, le projecteur se joue en face-à-face : un panneau chacun, soi à
 * gauche, de part et d'autre des propositions — puis les deux scores en
 * grand. La foule de huit, avec ses vedettes tirées du lot et son tableau de
 * huit lignes, laissait l'écran vide à deux (30 octobre 2026).
 */
test("à deux, le projecteur se joue en face-à-face", async ({ page }) => {
  test.setTimeout(180_000);
  await seConnecter(page, "Pierre", "pierre");
  await partieContreUnBot(page);
  await jouerJusquAuProjecteur(page);

  await expect(page.locator('[data-reveal-multi][data-format="face"]')).toBeVisible({ timeout: 30_000 });
  const panneaux = page.locator("[data-panneau]");
  await expect(panneaux).toHaveCount(2, { timeout: 20_000 });
  await expect(panneaux.first()).toContainText("toi");
  // Le face-à-face : avant le verdict, deux tuiles se font face et chacune dit
  // ce qu'elle donnerait — « Si c'est ça : … » (lib/multi/trappes.ts).
  await expect(page.locator("[data-si]")).toHaveCount(2, { timeout: 20_000 });
  await expect(page.locator("[data-si]").first()).toContainText("Si c’est ça");
  await expect(page.locator("[data-tuile][data-verdict=juste]").first()).toBeVisible({ timeout: 20_000 });

  // Puis la course : le score de chacun monte sur son panneau, sans changer
  // d'écran (1er novembre 2026).
  await expect(page.locator('[data-reveal-multi="tableau"]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("[data-panneau] [data-score]")).toHaveCount(2);

  // La finale s'annonce, et la partie finit sur son podium, sur la même scène
  // (lib/multi/podium.ts) : la deuxième marche, puis la première et sa victoire.
  // « Auto » coupé : sinon le projecteur enchaînerait aussi, et sauterait une question.
  await page.getByRole("button", { name: "Auto" }).click();
  await expect(page.getByRole("button", { name: "Auto" })).toHaveAttribute("aria-pressed", "false");
  for (let q = 2; q <= 5; q++) {
    await page.getByRole("button", { name: "Question suivante" }).click();
    await expect(page.getByText(`Question ${q}/5`)).toBeVisible({ timeout: 20_000 });
  }
  await expect(page.locator("[data-derniere-question]")).toBeVisible({ timeout: 10_000 });
  await expect(page.locator("[data-podium] [data-marche]")).toHaveCount(2, { timeout: 60_000 });
  await expect(page.locator("[data-podium] [data-marche][data-montee]")).toHaveCount(2, { timeout: 10_000 });
  await expect(page.locator("[data-podium] [data-victoire]")).toBeVisible({ timeout: 5_000 });
  await expect(page.locator("[data-podium-phrase]")).toContainText(/Victoire|Tu finis 2ᵉ/);
});
