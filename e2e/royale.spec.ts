import { expect, type Page, test } from "@playwright/test";
import { cran, rejoindreAuCode, seConnecter } from "./parcours";

/**
 * Le Battle Royale, de la porte au classement — et la mesure de son trafic.
 *
 * Premier parcours du mode : il fallait les bots instanciés pour asseoir une
 * table sans réunir cinquante personnes, et l'écran pour avoir quelque chose à
 * jouer. Ce qu'il tient, et qu'aucun test de fonction ne dit : que la porte
 * `/royale` mène à un salon, que le salon lance, qu'une vie perdue met
 * réellement quelqu'un hors jeu, que l'éliminé RESTE à table — regarder est la
 * moitié du mode —, que la salle renvoie qui n'en fait pas partie, et que le
 * transport aux charnières ne parle au serveur qu'une fois par question.
 *
 * CE QU'IL NE VERRA JAMAIS, et qui se regarde donc à l'œil :
 *
 * - **La synchronie du balayage entre deux écrans** — la même figure qui tombe
 *   au même instant chez deux joueurs. C'est elle qui fait le spectacle du
 *   mode, et rien ici ne la montre : deux pages pilotées par un parcours
 *   n'échantillonnent pas au même instant, et une figure « tombée » se lit sur
 *   un attribut, jamais sur l'instant où elle est tombée.
 * - **L'air mort.** La fermeture anticipée est interdite en royale : une
 *   question dont les dix ont répondu en quatre secondes laisse onze secondes
 *   d'écran immobile. Le parcours les traverse sans rien pouvoir en dire — c'est
 *   un temps, pas un état.
 * - **L'allure des animations** (`royale-chute`, `royale-blessure`) et la
 *   lisibilité des figures : nos navigateurs de parcours n'ont pas les polices
 *   d'emoji, ils affichent des carrés. Le parcours lit `data-etat`, qui dit ce
 *   que l'animation devrait raconter, jamais l'animation.
 * - **Une vraie table de cinquante.** Ces parcours en asseyent dix et
 *   vingt-cinq : c'est ce qui les fait tenir en une minute au lieu de cinq. La
 *   trappe à cinquante — deux rangées de foule par case — et deux colonnes de
 *   vingt-cinq restent donc non jouées.
 * - **La dernière réponse.** La trappe de la dernière question se joue avant
 *   `FinDeRoyale` (`tempsDeFinDeRoyale`, lib/multi/royale-ecran.ts) ; l'ordre
 *   est tenu par les tests de fonction, et le mouvement de la trappe, regardé
 *   à l'œil le 10 octobre 2026 sur des captures de ce parcours, ne l'est par
 *   rien ici. Il n'y a plus de grille entre les deux.
 */

/**
 * Dix joueurs : une royale qui FINIT, au lieu d'une qui dure dix-huit questions.
 *
 * À une vie, la table se vide en une à quatre questions — une question sur cinq
 * est un piège où tous les bots tombent sauf Circuit (voir `PART_DE_PIEGES`,
 * lib/multi/bots.ts), et un piège d'entrée termine la royale sur sa première
 * question. Le parcours ne parie donc sur aucun numéro : il attend la fin.
 */
const BOTS = 9;
const JOUEURS = BOTS + 1;

/**
 * La table de la vue de spectateur, et son compte de bots n'est pas au hasard.
 *
 * Vingt-quatre bots, c'est TROIS Circuit — les caractères tournent par sept
 * (`CARACTERES[rang % 7]`), et Circuit est le seul qui ne tombe pas dans les
 * pièges. Une suite de questions-pièges laisse donc trois survivants au lieu
 * d'un, et la royale continue au-delà de l'élimination qu'on est venu regarder.
 * À neuf bots il n'y a qu'un Circuit : trois pièges d'affilée (huit millièmes)
 * termineraient la partie sur la question même où l'on sort, et il n'y aurait
 * plus rien à regarder.
 */
const BOTS_SPECTATRICE = 24;
const JOUEURS_SPECTATRICE = BOTS_SPECTATRICE + 1;

/**
 * Le plus court chrono que la porte propose, et son libellé porte l'unité.
 *
 * Le parcours passe l'essentiel de son temps à attendre l'échéance : la royale
 * interdit la fermeture anticipée, donc une question dure son chrono entier même
 * quand tout le monde a répondu. Les bots, eux, répondent tous avant 8,5 s —
 * `planDuBot` borne leurs temps sous 85 % du chrono.
 */
const TEMPS = "10 s";

/**
 * La moitié gauche des figures, et SEULEMENT elle.
 *
 * `[data-figure]` existe DEUX FOIS par joueur : une fois dans la bande des
 * écrans étroits, une fois dans les colonnes. Un sélecteur non porté compte
 * double et n'en dit rien.
 */
const figuresAGauche = (page: Page) => page.locator('[data-colonne="gauche"] [data-figure]');

/**
 * Les trois endroits de l'écran large où une figure peut être, et jamais la
 * bande étroite — `lg:hidden` la cache sans la retirer du DOM, donc un sélecteur
 * non porté compterait double.
 *
 * LES COLONNES PORTENT QUI EST À TABLE — en lice ou éliminée, chacune sur sa
 * case depuis le 14 octobre 2026 —, et la bande des sorties qui est parti. La
 * promesse « personne ne disparaît de l'écran » n'a pas bougé, donc ce sont
 * les trois qu'il faut regarder ensemble.
 */
const PORTEES = ["gauche", "droite", "sorties"] as const;
const surLEcran = (suffixe: string) => PORTEES.map((c) => `[data-colonne="${c}"] ${suffixe}`).join(", ");
const figuresALEcran = (page: Page) => page.locator(surLEcran("[data-figure]"));

/** La figure de quelqu'un, où qu'elle soit posée — en lice ou sortie. */
const figureDe = (page: Page, username: string) => page.locator(surLEcran(`[data-figure="${username}"]`));

/** Le compteur de question, sans « /M » en royale : le tampon rallonge la liste en cours de partie. */
const compteurDeQuestion = (page: Page, n: number) => page.getByText(new RegExp(`^Question ${n}$`));

/**
 * Répond à la question en cours — sans certitude, la royale n'en mise pas.
 *
 * « A » est juste et « B » est faux à toutes les questions du corpus des
 * parcours, lettre comprise dans le libellé (voir scripts/semer-e2e.ts) : c'est
 * ce qui permet de perdre une vie à coup sûr au lieu de dépendre du tirage.
 *
 * N'ATTEND PAS QUE LA QUESTION TOURNE, et ce n'est pas un raccourci : en royale
 * elle ne tourne qu'à l'échéance, quoi qu'aient fait les joueurs, et la charge
 * suivante arrive à la charnière. L'appelant attend donc, nommément, la question
 * qu'il veut voir.
 */
async function repondreEnRoyale(page: Page, lettre: "A" | "B"): Promise<void> {
  const tuiles = page.getByTestId("proposition");
  const cible = tuiles
    .filter({ hasText: new RegExp(`^${lettre}[)\\s]`) })
    .or(tuiles.filter({ hasText: new RegExp(`^${lettre}$`) }))
    .first();
  await expect(cible).toBeEnabled({ timeout: 60_000 });
  await cible.click();
}

/**
 * Répond au clavier seul (Pierre, 27 octobre 2026) : une flèche pose le curseur
 * sur la première proposition, les flèches le promènent jusqu'à la lettre
 * voulue, Entrée valide. Les propositions sont en grille de deux : droite, bas,
 * gauche les visitent toutes.
 *
 * Qu'Entrée ait répondu, la tuile le dit tout de suite (`aria-pressed`) ; que
 * le serveur ait reçu la bonne lettre, la trappe le dit ensuite — `data-mien`
 * est sur la case qu'on a choisie.
 *
 * L'ATTENTE D'AVANT GUETTAIT LE CHRONO, PAS LA RÉPONSE. Elle attendait que les
 * propositions se ferment, dix secondes au plus — or en royale, choisir ne
 * ferme rien : c'est l'échéance qui les ferme, 9,7 s après leur ouverture
 * (`MARGE_DE_CHARNIERE_MS`). Elle passait donc même quand Entrée ne faisait
 * rien, et échouait quand le chrono fermait un souffle après ses dix secondes :
 * en Firefox, sous la charge du hook, le 1er novembre 2026.
 */
async function repondreAuClavier(page: Page, lettre: "A" | "B"): Promise<void> {
  const tuiles = page.getByTestId("proposition");
  await expect(tuiles.first()).toBeEnabled({ timeout: 60_000 });
  const visee = new RegExp(`^${lettre}([)\\s]|$)`);
  const auCurseur = () =>
    page.evaluate(() => (document.activeElement?.matches('[data-testid="proposition"]') ? (document.activeElement.textContent ?? "").trim() : ""));
  const choisie = page.locator('[data-testid="proposition"][aria-pressed="true"]');
  await page.keyboard.press("ArrowDown");
  for (const touche of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]) {
    if (visee.test(await auCurseur())) break;
    await page.keyboard.press(touche);
  }
  expect(await auCurseur(), "les flèches n'ont pas mené à la proposition").toMatch(visee);
  // Un relevé instantané : les flèches déplacent le curseur, elles ne
  // choisissent pas — sinon c'est elles, et non Entrée, que la suite créditerait.
  expect(await choisie.count(), "les flèches ont répondu avant Entrée").toBe(0);
  await page.keyboard.press("Enter");
  // Le choix se peint dans l'image qui suit la touche : cinq secondes sont
  // larges, et l'échéance ne pose `aria-pressed` sur rien — l'attente ne peut
  // plus passer grâce au chrono.
  await expect(choisie, "Entrée n'a pas répondu").toHaveText(visee, { timeout: 5_000 });
}

/**
 * Ouvre une royale et rend son code, une fois la table assise.
 *
 * /royale ouvre d'emblée un salon depuis le 30 octobre 2026 : la porte de
 * l'écran de configuration est partie avec lui, et les crans sont des tuiles
 * du salon.
 *
 * Le code se lit par la phrase qui l'annonce et non par la classe de sa carte,
 * comme le fait le parcours du Multijoueur : un parcours qui connaît les classes
 * casse à la moindre retouche de style, ce qui apprend à ne plus toucher au
 * style. Les cinq caractères sont eux-mêmes le point d'accroche, et la carte les
 * masque en points quand on joue en stream — ce que ce repli sur le libellé rend
 * visible plutôt que muet.
 */
async function ouvrirUneRoyale(page: Page, vies: string, bots: number): Promise<string> {
  await page.goto("/royale");
  await expect(page.getByRole("heading", { name: /Salon/ })).toBeVisible({ timeout: 40_000 });
  await cran(page, "Temps par question", TEMPS).click();
  await cran(page, "Vies au départ", vies).click();
  await cran(page, "Bots à la table", String(bots)).click();
  await expect(page.getByText(`${bots + 1}/50 joueurs`)).toBeVisible({ timeout: 30_000 });
  const carte = page.getByText(/Partage ce code/).locator("..");
  return (await carte.getByText(/^[A-Z0-9]{5}$/).textContent())?.trim() ?? "";
}

/**
 * Une royale d'un bout à l'autre : la table assise, le lancement, une vie
 * perdue, le classement.
 *
 * UNE VIE, ET NEUF BOTS — réglé pour que la partie FINISSE. À cinquante et trois
 * vies, une royale peut encore compter sept joueurs après dix-huit questions ;
 * ici elle tient en quelques questions. Un parcours qui espère une fin est un
 * parcours qui expire.
 */
test("une royale s'ouvre, s'assoit à dix, se lance et rend son classement", async ({ page }) => {
  test.setTimeout(360_000);
  await seConnecter(page, "Pierre", "pierre");

  const code = await ouvrirUneRoyale(page, "1", BOTS);
  expect(code).toMatch(/^[A-Z0-9]{5}$/);

  // Le salon dit la table qu'il a — pas le plafond. Dix places prises sur
  // cinquante, et les quarante libres en une ligne de texte plutôt qu'en
  // quarante cases vides qui pousseraient « Lancer » hors de l'écran.
  await expect(page.getByText(`${JOUEURS}/50 joueurs`)).toBeVisible();
  // Les vies se lisent sur leur tuile, qui a remplacé la puce « 1 vie chacun » (30 octobre 2026).
  await expect(page.getByRole("radiogroup", { name: "Vies au départ" }).getByRole("radio", { checked: true })).toHaveText("1");
  await expect(page.getByText(/Encore 40 places/)).toBeVisible();
  await expect(page.locator("[data-joueur]")).toHaveCount(JOUEURS);
  // La règle du mode est écrite là où on la lit avant de jouer.
  await expect(page.getByText(/À zéro vie on reste à table/)).toBeVisible();

  await page.getByRole("button", { name: "Lancer la royale" }).click();

  // Première question : les dix figures encadrent la question, et la jauge du
  // mode remplace le « /M » — dix en lice, une vie.
  await expect(compteurDeQuestion(page, 1)).toBeVisible({ timeout: 60_000 });
  await expect(figuresAGauche(page)).toHaveCount(Math.ceil(JOUEURS / 2));
  await expect(page.locator(`[data-en-lice="${JOUEURS}"]`)).toBeVisible();
  await expect(page.locator('[data-mes-vies="1"]')).toBeVisible();
  // Un témoin sur la colonne : s'il est encore là sous la trappe, c'est le même
  // élément, et seul le bloc du milieu a changé (Pierre, 27 octobre 2026).
  await page.locator('[data-colonne="gauche"]').evaluate((el) => el.setAttribute("data-temoin", "question-1"));

  // On se trompe, avec une seule vie : l'élimination est acquise, et le parcours
  // ne la doit pas au tirage. Au clavier, sans toucher la souris.
  await repondreAuClavier(page, "B");

  // LA BONNE RÉPONSE SE DIT PAR LA TRAPPE. Notre figure sort de sa colonne et
  // rejoue notre sélection, puis les trappes des mauvaises réponses s'ouvrent
  // — la nôtre comprise, puisque « B » est faux.
  const trappe = page.locator("[data-trappe-scene]");
  await expect(trappe).toBeVisible({ timeout: 60_000 });
  // Sur l'écran de la question, à sa taille : ses colonnes, avec les dix
  // figures d'avant le tour — et LES MÊMES colonnes, que la trappe n'a pas
  // remontées.
  await expect(trappe.locator('[data-colonne="gauche"] [data-figure]')).toHaveCount(Math.ceil(JOUEURS / 2));
  await expect(trappe.locator('[data-colonne="gauche"][data-temoin="question-1"]')).toHaveCount(1);
  await expect(trappe.locator('[data-trappe-boule="pierre"]')).toBeAttached();
  await expect(trappe.locator("[data-trappe-dalle][data-mien]")).toHaveAttribute("data-ouverte", "", { timeout: 20_000 });
  await expect(trappe.locator("[data-trappe-dalle][data-juste]")).toHaveAttribute("data-verte", "", { timeout: 10_000 });

  // La royale va au bout sans nous. Le classement porte les dix, et notre sortie
  // est datée de la question où elle a eu lieu.
  //
  // Cinq minutes, soit sept questions : chacune coûte une quarantaine de
  // secondes, et les bots tiennent parfois jusqu'à la cinquième. À trois
  // minutes, le parcours échouait au reveal de cette cinquième, la fin à
  // quelques secondes (mesuré le 6 décembre 2026 : 1, 2 ou 4 questions sur
  // six parties, de 19 à 147 s).
  await expect(page.getByRole("heading", { name: /Fin de la royale|Victoire/ })).toBeVisible({ timeout: 300_000 });
  await expect(page.getByRole("table", { name: "Classement de la royale" })).toBeVisible();
  await expect(page.locator("[data-classement]")).toHaveCount(JOUEURS);
  await expect(page.locator('[data-classement="pierre"]')).toContainText("Question 1");
  // Sans projecteur, et c'est la décision du mode : le classement voyage avec la
  // dernière charge, et le sondage s'arrête là.
  await expect(page.getByRole("button", { name: "Lancer le reveal" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Nouvelle royale" })).toBeVisible();
});

/**
 * À zéro vie on reste à table, et la suite continue de s'afficher.
 *
 * C'est la moitié du mode, et la seule qu'un écran de sortie ferait disparaître
 * sans bruit : éliminé et parti sont presque des contraires — le parti a fermé
 * son onglet, l'éliminé regarde. `ecranDeRoyale` ne reçoit d'ailleurs pas de
 * quoi les confondre, et ce parcours est ce qui le vérifie bout à bout.
 */
test("à zéro vie, la joueuse éliminée reste à table et voit la suite", async ({ page }) => {
  test.setTimeout(240_000);
  const VIES = 3;
  await seConnecter(page, "Pierre", "pierre");

  await ouvrirUneRoyale(page, String(VIES), BOTS_SPECTATRICE);
  await expect(page.getByText(`${JOUEURS_SPECTATRICE}/50 joueurs`)).toBeVisible();
  await page.getByRole("button", { name: "Lancer la royale" }).click();

  // Trois questions, trois erreurs : une vie par question, et la jauge les
  // décompte. C'est aussi ce qui prouve que le silence n'est pas la seule façon
  // de perdre une vie.
  for (let q = 1; q <= VIES; q++) {
    await expect(compteurDeQuestion(page, q)).toBeVisible({ timeout: 90_000 });
    if (q === 1) await page.locator('[data-colonne="gauche"]').evaluate((el) => el.setAttribute("data-temoin", "question-1"));
    await expect(page.locator(`[data-mes-vies="${VIES - q + 1}"]`)).toBeVisible();
    await repondreEnRoyale(page, "B");
  }

  // La quatrième question arrive AVEC notre élimination : la charge d'une
  // charnière porte le tour résolu et la question suivante d'un seul coup.
  await expect(compteurDeQuestion(page, VIES + 1)).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('[data-mes-vies="0"]')).toBeVisible({ timeout: 60_000 });
  // Trois trappes plus loin, toujours les colonnes de la première question :
  // d'une question à l'autre, seul le milieu se recharge.
  await expect(page.locator('[data-colonne="gauche"][data-temoin="question-1"]')).toHaveCount(1);
  // Plus de cœurs, et le mot à leur place : ce que le mode promet à qui sort.
  await expect(page.getByText("spectacle")).toBeVisible();
  // Ni écran de sortie, ni écran de fin : on est toujours devant la question.
  await expect(page.getByText("Tu as quitté cette royale.")).toHaveCount(0);
  await expect(page.getByText("Cette royale s'est arrêtée.")).toHaveCount(0);
  await expect(figureDe(page, "pierre")).toHaveAttribute("data-etat", /tombe|spectateur/, { timeout: 40_000 });
  // ÉLIMINÉE, ELLE GARDE SA CASE (Pierre, 14 octobre 2026) : grise, ses
  // accessoires abîmés, dans sa colonne — et plus dans la bande des sorties,
  // qui ne porte que qui a quitté la partie.
  await expect(
    page.locator('[data-colonne="gauche"] [data-figure="pierre"], [data-colonne="droite"] [data-figure="pierre"]'),
  ).toHaveAttribute("data-abimee", "");
  await expect(page.locator('[data-colonne="sorties"] [data-figure="pierre"]')).toHaveCount(0);
  // LA TABLE EST TOUJOURS ENTIÈRE À L'ÉCRAN — spectateurs compris : une grille
  // bâtie sur les seuls entrants du tour les aurait fait disparaître.
  //
  // Le comptage a changé de forme avec les paliers, pas de sens : les colonnes
  // ne portent que celles en lice, et les sorties ont leur bande. C'est donc la
  // somme des trois qu'on compte, et c'est même plus fort qu'avant — l'ancienne
  // assertion ne regardait qu'une moitié.
  await expect(figuresALEcran(page)).toHaveCount(JOUEURS_SPECTATRICE);

  // ET LE SONDAGE CONTINUE. Une question de plus arrive sans nous, en lice
  // strictement moins nombreux : c'est ça, regarder.
  await expect(compteurDeQuestion(page, VIES + 2)).toBeVisible({ timeout: 90_000 });
  await expect(page.locator('[data-mes-vies="0"]')).toBeVisible();
  await expect(figureDe(page, "pierre")).toHaveAttribute("data-etat", "spectateur");

  // MAIS ELLE NE RÉPOND PLUS. Les propositions arrivent — on suit la partie —
  // fermées, et une phrase dit pourquoi. Le serveur refusait déjà la réponse,
  // en silence : la tuile se laissait peindre, et rien ne disait qu'elle ne
  // comptait pas.
  //
  // Un relevé instantané, et non une attente : `toHaveCount(0)` sur les
  // propositions ouvertes finirait toujours par passer, le jour où la
  // question s'en va — ce test-là ne pourrait pas échouer.
  await expect(page.getByTestId("proposition").first()).toBeVisible({ timeout: 60_000 });
  expect(
    await page.locator('[data-testid="proposition"]:enabled').count(),
    "une joueuse hors jeu pouvait encore choisir une proposition",
  ).toBe(0);
  await expect(page.locator("[data-hors-jeu]")).toBeVisible();
  const enLice = Number(await page.locator("[data-en-lice]").getAttribute("data-en-lice"));
  expect(enLice, "la table se vide à mesure que les questions passent").toBeLessThan(JOUEURS_SPECTATRICE);
  expect(enLice, "il reste de quoi regarder : la royale n'est pas finie").toBeGreaterThanOrEqual(2);
});

/**
 * LA MESURE QUE PERSONNE N'AVAIT FAITE : combien de requêtes une royale coûte
 * par joueur et par question. Et, au passage, la garde d'appartenance.
 *
 * Le gain annoncé du transport — 53 → 3,3 requêtes par seconde à cinquante
 * joueurs — est un compte fait à la main, recalculé trois fois, jamais observé.
 * Ce qui le porte est une affirmation observable d'ici : **un joueur fait UNE
 * requête de charnière et UN envoi de réponse par question**, soit deux. Le
 * reste du compte est de l'arithmétique sur la durée d'un cycle (balayage +
 * lecture + chrono) et sur le nombre de joueurs.
 *
 * ON MESURE LES DEUX RÔLES, parce qu'ils ne coûtent pas la même chose : le
 * meneur arbitre à chaque charnière (6N + 7 lignes lues), les quarante-neuf
 * autres se contentent de lire (2N + 3), et le compte annoncé suppose qu'ils
 * font le même NOMBRE de requêtes. Une royale à un seul humain ne montrerait
 * que le meneur, qui est un cinquantième de la table.
 *
 * Les chiffres mesurés sont attachés au rapport du parcours et écrits sur la
 * sortie plutôt que gardés par une égalité : ils dépendent de la charge de la
 * machine. L'assertion, elle, porte sur un plafond qui rougit si le mode
 * redevenait bavard — à une requête par seconde, un cycle de quinze secondes en
 * compterait une quinzaine.
 */
const PLAFOND_PAR_CYCLE = 5;

test("aux charnières, une royale coûte deux requêtes par joueur et par question", async ({ browser }, infos) => {
  test.setTimeout(300_000);
  const CYCLES = 4;
  const [meneurCtx, suiveuseCtx] = await Promise.all([browser.newContext(), browser.newContext()]);
  const [meneur, suiveuse] = await Promise.all([meneurCtx.newPage(), suiveuseCtx.newPage()]);

  await seConnecter(meneur, "Pierre", "pierre");
  await seConnecter(suiveuse, "Tony", "tony");

  // Cinq vies : personne ne sort en quatre questions — il faudrait cinq
  // mauvaises — donc les deux pages jouent tous les cycles mesurés.
  const code = await ouvrirUneRoyale(meneur, "5", BOTS);
  const id = new URL(meneur.url()).pathname.split("/").pop() ?? "";
  expect(id).toMatch(/.+/);

  /*
   * LA GARDE D'APPARTENANCE, avant que Tony ne rejoigne — la seule chose de cet
   * écran qu'un parcours peut voir rougir, et elle est vérifiée au serveur pour
   * une raison précise : un 403 n'atteindrait jamais l'écran
   * (`useSondageAuxCharnieres` jette tout ce qui n'est pas 2xx sans le lire),
   * donc un compte étranger resterait en chargement sous le bandeau hors ligne,
   * indéfiniment. Ici il est renvoyé à Jouer, sans un mot sur l'existence de
   * la salle.
   *
   * Portée par ce parcours plutôt que par le sien : elle a besoin d'une royale
   * et d'un second compte, que celui-ci monte déjà.
   */
  await suiveuse.goto(`/royale/${id}`);
  await expect(suiveuse).toHaveURL(/\/jouer$/, { timeout: 30_000 });
  await expect(suiveuse.getByRole("heading", { name: "Jouer" })).toBeVisible({ timeout: 30_000 });

  await rejoindreAuCode(suiveuse, code);
  await expect(suiveuse.getByRole("heading", { name: /Salon/ })).toBeVisible({ timeout: 40_000 });
  await expect(meneur.getByText(`${JOUEURS + 1}/50 joueurs`)).toBeVisible({ timeout: 30_000 });

  /**
   * Le journal réseau, par page — ouvert ICI et pas plus tôt.
   *
   * La connexion et le salon ne sont pas ce qu'on mesure, et le salon sonde
   * d'ailleurs à sa cadence d'une seconde : faute de charnière à viser, rien ne
   * date l'arrivée du trente-septième joueur ni le clic de l'hôte.
   *
   * On ne garde que ce qui parle au serveur DU JEU : la route de charnière et
   * les actions serveur (un POST sur l'adresse de la page). Les fichiers
   * statiques n'entrent pas — chargés une fois, ils ne disent rien du transport.
   *
   * L'hôte se lit sur la page elle-même plutôt que sur une constante : recopier
   * le `baseURL` de `playwright.config.ts` le laisserait dériver, et un filtre
   * qui ne retient plus rien ne se voit pas — c'est ce que le plancher plus bas
   * garde, et c'est mieux encore de ne pas avoir à le garder.
   */
  const journal = (page: Page, nom: string) => {
    const hote = new URL(page.url()).host;
    const lignes: { t: number; quoi: string }[] = [];
    page.on("request", (requete) => {
      const url = new URL(requete.url());
      if (url.host !== hote) return;
      if (url.pathname.startsWith("/_next/") || /\.(css|js|png|svg|woff2?|ico|mp3|webp)$/.test(url.pathname)) return;
      lignes.push({ t: Date.now(), quoi: `${requete.method()} ${url.pathname}${url.search}` });
    });
    return { nom, lignes };
  };
  const journaux = [journal(meneur, "meneur (il arbitre)"), journal(suiveuse, "suiveuse (elle ne fait que lire)")];

  await meneur.getByRole("button", { name: "Lancer la royale" }).click();

  // Un cycle va de l'apparition d'une question à celle de la suivante :
  // exactement ce que le calcul annoncé appelle ainsi — balayage, lecture,
  // chrono. « A » est la bonne réponse du corpus, donc personne ne perd de vie.
  const marques: number[] = [];
  for (let q = 1; q <= CYCLES + 1; q++) {
    await Promise.all([
      expect(compteurDeQuestion(meneur, q)).toBeVisible({ timeout: 90_000 }),
      expect(compteurDeQuestion(suiveuse, q)).toBeVisible({ timeout: 90_000 }),
    ]);
    marques.push(Date.now());
    if (q === 1) {
      // Entrée par le code, Tony est une amie de la table : cadre bleu et nom
      // chez le meneur, quand les bots n'ont rien (Pierre, 27 octobre 2026).
      await expect(meneur.locator(surLEcran('[data-figure="tony"][data-ami]'))).toHaveCount(1);
      await expect(meneur.locator(surLEcran('[data-figure^="bot:"][data-ami]'))).toHaveCount(0);
      await expect(meneur.locator(surLEcran('[data-figure="pierre"][data-ami]'))).toHaveCount(0);
    }
    if (q <= CYCLES) await Promise.all([repondreEnRoyale(meneur, "A"), repondreEnRoyale(suiveuse, "A")]);
  }

  const durees = marques.slice(1).map((t, i) => t - marques[i]);
  const cycleMoyenMs = durees.reduce((a, b) => a + b, 0) / durees.length;
  const lignesDuRapport = [
    `${JOUEURS + 1} joueurs (dont ${BOTS} bots), chrono ${TEMPS}, ${CYCLES} cycles mesurés`,
    `cycle moyen : ${Math.round(cycleMoyenMs)} ms — détail : ${durees.join(", ")} ms`,
    "(un cycle long est un énoncé long : sa lecture précède le chrono, qui reste celui du salon)",
  ];
  /** Le régime établi : sans le premier cycle, qui paie le passage du salon à la question. */
  const enRegime: number[] = [];

  for (const { nom, lignes } of journaux) {
    const parCycle = durees.map((_, i) => lignes.filter((l) => l.t >= marques[i] && l.t < marques[i + 1]));
    const comptes = parCycle.map((c) => c.length);
    const moyenne = comptes.reduce((a, b) => a + b, 0) / comptes.length;
    const stables = comptes.slice(1);
    enRegime.push(stables.reduce((a, b) => a + b, 0) / stables.length);
    lignesDuRapport.push(
      `${nom} : ${comptes.join(" + ")} requêtes, soit ${moyenne.toFixed(2)} par cycle`,
      ...parCycle.map((c, i) => `  cycle ${i + 1} : ${c.map((l) => l.quoi).join(" | ") || "aucune"}`),
    );
    // Un plafond, et non une égalité : c'est lui qui rougit si le mode
    // redevenait bavard, et il ne dépend pas de la charge de la machine.
    expect(moyenne, `${nom} : le transport aux charnières demande deux requêtes par cycle`).toBeLessThanOrEqual(
      PLAFOND_PAR_CYCLE,
    );
    // ET UN PLANCHER, qui n'a rien d'une coquetterie : sans lui, un filtre de
    // journal qui ne retiendrait plus rien ferait passer ce parcours au vert en
    // ne mesurant RIEN. Une charnière et une réponse : c'est le minimum qu'un
    // joueur qui joue produise, et le mesurer est la condition pour que le
    // plafond au-dessus veuille dire quelque chose.
    expect(moyenne, `${nom} : le journal réseau n'a rien retenu — la mesure ne mesure plus`).toBeGreaterThanOrEqual(2);
  }

  /*
   * CE QUE LA MESURE DIT DU COMPTE ANNONCÉ.
   *
   * Le compte est « 1 GET de charnière + 1 POST de réponse par joueur et par
   * cycle », rapporté à un cycle de 30 s à cinquante joueurs (révélation 2,6 s
   * + grille 8,4 s — sept secondes de balayage au plancher de lisibilité, plus
   * le repos qui laisse la dernière chute finir — + lecture ~4 s + chrono 15 s) :
   * 50 × 2 ÷ 30 = 3,3 requêtes par seconde. Ce chiffre bouge à chaque fois que
   * le mode change de rythme, et c'est de l'arithmétique, jamais une
   * régression : le numérateur, lui, ne bouge pas.
   * Ce qui s'observe d'ici est le NUMÉRATEUR — la seule moitié qui dépende du
   * code plutôt que d'un choix de question et d'un nombre de joueurs.
   */
  const [meneurEnRegime, suiveuseEnRegime] = enRegime;
  const CYCLE_ANNONCE_S = 30;
  const parCycleA50 = 49 * suiveuseEnRegime + meneurEnRegime;
  lignesDuRapport.push(
    `en régime établi : ${meneurEnRegime.toFixed(2)} (meneur) et ${suiveuseEnRegime.toFixed(2)} (suiveuse) par cycle`,
    `porté à 50 joueurs sur le cycle annoncé de ${CYCLE_ANNONCE_S} s : ${parCycleA50} requêtes par cycle, soit ${(parCycleA50 / CYCLE_ANNONCE_S).toFixed(2)} req/s — le compte annonce 3,3`,
  );

  const rapport = lignesDuRapport.join("\n");
  console.log(`\n=== trafic d'une royale aux charnières ===\n${rapport}\n`);
  await infos.attach("trafic-royale.txt", { body: rapport, contentType: "text/plain" });

  await Promise.all([meneurCtx.close(), suiveuseCtx.close()]);
});
