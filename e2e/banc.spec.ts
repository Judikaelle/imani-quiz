import { expect, type Page, test } from "@playwright/test";
import { aller, seConnecter } from "./parcours";

/**
 * Le groupe de réglages qui porte ce titre.
 *
 * Par section et non par rang : « décalage vertical » existe quatre fois et
 * « durée » neuf, et viser le premier venu revient à régler le sticker en
 * croyant régler l'énoncé — c'est exactement ce qui a fait passer ce test
 * pour cassé alors qu'il visait à côté.
 */
function groupe(page: Page, titre: string) {
  return page.locator("section").filter({ has: page.getByRole("heading", { name: titre, exact: true }) });
}

/**
 * Le banc d'essai montre le vrai projecteur, et lui seul.
 *
 * Il y en avait deux, au choix : la vraie scène et une schématique faite de
 * rectangles. La schématique tenait à une chose — elle seule désignait au
 * survol le réglage qui pilote chaque bloc. La vraie sait le faire depuis
 * qu'elle porte des repères `data-bloc`, et garder les deux revenait à régler
 * sur l'une ce qu'on juge sur l'autre.
 */
async function ouvrirLeBanc(page: Page) {
  await seConnecter(page, "Pierre", "pierre");
  await aller(page, "/debug?onglet=regler");
  // « La bonne réponse » n'existe que dans le composant du jeu : la voir prouve
  // que c'est bien le projecteur qui est à l'écran, et non un croquis.
  //
  // Exact, parce que le Banc affiche AUSSI des phrases : le panneau des temps
  // décrit chaque curseur, et « la bonne réponse » revient forcément dans
  // celle du verdict. Sans ça, ce repère tombe le jour où l'on écrit une
  // explication — ce qui est arrivé, sur les vingt parcours d'un coup.
  await expect(page.getByText("La bonne réponse", { exact: true })).toBeVisible({ timeout: 20_000 });
}

test("le banc n'a qu'une scène, et c'est le vrai projecteur", async ({ page }) => {
  await ouvrirLeBanc(page);
  // Plus de bascule : ni l'une ni l'autre des deux vues d'avant.
  await expect(page.getByRole("button", { name: "Réelle" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Réglage" })).toHaveCount(0);
});

/**
 * Régler doit peindre la scène, pas seulement le champ.
 *
 * L'apparence vivait dans un profil que seule la couche des macarons lisait :
 * on pouvait changer une teinte et ne rien voir bouger, ce qui est la pire
 * façon de régler — on croit que le réglage ne sert à rien, alors qu'il n'est
 * simplement pas branché. Ces trois tests-là vérifient le branchement de
 * chaque famille, et rien d'autre : ce qui fait une belle valeur ne se teste
 * pas, ce qui l'empêche d'arriver à l'écran, si.
 */
test("une couleur réglée au banc peint le vrai projecteur", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByRole("button", { name: "Apparence" }).click();

  const peinte = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("*")].some((e) => getComputedStyle(e).borderColor === "rgb(255, 0, 0)"),
    );
  expect(await peinte()).toBe(false);

  // Le champ, et non le bouton qui ouvre la roue à côté : les deux portent le
  // nom du réglage, parce qu'un lecteur d'écran doit savoir de quelle couleur
  // est cette roue-là. On vise donc le rôle.
  await page.getByRole("textbox", { name: "ta couleur", exact: true }).fill("rgb(255, 0, 0)");
  await expect.poll(peinte, { timeout: 10_000, message: "la teinte n'a pas atteint la scène" }).toBe(true);
});

/**
 * Une taille réglée au banc grandit vraiment le texte visé.
 *
 * Le curseur posait bien sa valeur sur le bloc, en `rem`. Mais ce qu'il y a
 * dedans — le score en `text-5xl`, le nom du joueur en `text-lg` — porte des
 * tailles ABSOLUES, elles aussi en `rem` : elles n'héritent de rien, et le
 * curseur ne changeait donc rien du tout. Deux curseurs pour rien, c'est-à-dire
 * pire que deux curseurs absents.
 *
 * On mesure ici ce que le navigateur calcule, pas ce que le style déclare :
 * c'est la seule façon de voir la différence entre « la valeur est posée » et
 * « le texte a grandi ».
 */
test("une taille réglée au banc grandit le vrai projecteur", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByRole("button", { name: "Apparence" }).click();

  // Le plus gros texte du bloc visé, en pixels calculés.
  const corpsDe = (bloc: string) =>
    page.evaluate((sel) => {
      const racine = document.querySelector(`[data-bloc="${sel}"]`);
      if (!racine) return 0;
      const tailles = [...racine.querySelectorAll("*")].map((e) => Number.parseFloat(getComputedStyle(e).fontSize));
      return Math.max(0, ...tailles);
    }, bloc);

  const scoreAvant = await corpsDe("tableau");
  const colonneAvant = await corpsDe("colonnes");
  expect(scoreAvant, "le tableau des scores est introuvable").toBeGreaterThan(0);
  expect(colonneAvant, "les colonnes sont introuvables").toBeGreaterThan(0);

  await page.getByRole("slider", { name: "texte des scores" }).fill("1.8");
  await expect
    .poll(() => corpsDe("tableau"), { timeout: 10_000, message: "le texte des scores n'a pas bougé" })
    .toBeGreaterThan(scoreAvant * 1.3);

  await page.getByRole("slider", { name: "texte des colonnes" }).fill("1.6");
  await expect
    .poll(() => corpsDe("colonnes"), { timeout: 10_000, message: "le texte des colonnes n'a pas bougé" })
    .toBeGreaterThan(colonneAvant * 1.2);
});

test("un placement réglé au banc déplace le bloc", async ({ page }) => {
  await ouvrirLeBanc(page);
  // Par la liste des blocs : le placement est un réglage DU bloc, et se règle
  // là où sont les autres. L'onglet qui alignait trente curseurs — trois par
  // bloc, sans dire à quoi ils appartenaient — a disparu avec elle.
  await page.getByRole("button", { name: "Blocs" }).click();
  await page.getByRole("button", { name: /l'énoncé/ }).click();

  const enonce = page.locator('[data-bloc="enonce"]').first();
  const transforme = () => enonce.evaluate((e) => getComputedStyle(e).transform);
  // Rien n'est posé tant que le placement est neutre : un `transform: none`
  // gratuit créerait un contexte d'empilement là où il n'y en avait pas.
  expect(await transforme()).toBe("none");

  await page.locator("aside").getByLabel("décalage vertical").fill("40");
  await expect
    .poll(transforme, { timeout: 10_000, message: "le décalage n'a pas atteint le bloc" })
    .not.toBe("none");
});

/**
 * Un bloc qui entre en s'animant se laisse quand même placer.
 *
 * Le décompte porte `duel-drop`, dont les images posent un `transform` — et
 * l'animation est remplie en `both`, donc sa dernière image le fige POUR
 * TOUJOURS. Le placement s'écrivait sur le même élément : l'animation lui
 * prenait la propriété des mains, et les trois curseurs du bloc ne déplaçaient
 * rien. C'est le défaut que l'énoncé avait déjà eu, et qui s'était réglé de la
 * même façon — une enveloppe pour le placement, l'animation sur la carte.
 *
 * Vérifier `transform !== none` ne suffit donc pas ici : l'animation en pose
 * un de toute façon. On regarde où le bloc se trouve à l'écran.
 */
test("un bloc qui s'anime en entrant se laisse quand même déplacer", async ({ page }) => {
  await ouvrirLeBanc(page);

  // Le décompte n'existe qu'une fois les points donnés : on pose la frise au bout.
  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  await piste.fill(String(Number(await piste.getAttribute("max"))));

  await page.getByRole("button", { name: "Blocs" }).click();
  await page.getByRole("button", { name: /le décompte des points/ }).click();

  const decompte = page.locator('[data-bloc="decompte"]').first();
  await expect(decompte).toBeVisible({ timeout: 15_000 });
  const avant = await decompte.boundingBox();

  await page.locator("aside").getByLabel("décalage vertical").fill("40");
  await expect
    .poll(async () => (await decompte.boundingBox())?.y ?? 0, {
      timeout: 10_000,
      message: "le décompte n'a pas bougé d'un pixel",
    })
    .toBeGreaterThan((avant?.y ?? 0) + 8);
});

test("une durée d'animation réglée au banc descend jusqu'à la scène", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByRole("button", { name: "Animations" }).click();

  // La variable est posée sur la racine du projecteur ; ce qu'on vérifie est
  // qu'elle DESCEND, puisque c'est par héritage que les règles de globals.css
  // la lisent, quelle que soit leur profondeur.
  const heritee = () =>
    page
      .locator('[data-bloc="enonce"]')
      .first()
      .evaluate((e) => getComputedStyle(e).getPropertyValue("--duel-rise-duree").trim());
  expect(await heritee()).toBe("350ms");

  await groupe(page, "l'entrée par le bas").getByLabel("durée").fill("1200");
  await expect
    .poll(heritee, { timeout: 10_000, message: "la durée n'a pas atteint la scène" })
    .toBe("1200ms");
});

/**
 * Cliquer un bloc ouvre TOUS ses réglages.
 *
 * Le survol en désigne un ; le clic les rassemble. C'est l'autre façon de
 * chercher : on ne descend plus la liste des familles en se demandant si ce
 * qui traîne est un temps ou une taille — on désigne ce qui traîne.
 *
 * Ce parcours garde le RASSEMBLEMENT, pas l'apparence : que les cinq familles
 * soient là, et que l'une d'elles écrive bien dans le même profil que l'onglet
 * qui la contenait avant.
 */
test("cliquer un bloc rassemble tous ses réglages", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.locator('[data-bloc="colonnes"]').first().click();

  const panneau = page.locator("aside");
  await expect(panneau.getByRole("heading", { name: "les colonnes" })).toBeVisible({ timeout: 10_000 });
  for (const famille of ["Où il se pose", "Sa taille", "Ses temps", "Ses couleurs", "Ses animations"]) {
    await expect(panneau.getByRole("heading", { name: new RegExp(famille) })).toBeVisible();
  }

  // Les temps proposés sont ceux du scénario affiché, et non la liste
  // complète : « Le pari perdu » — le cas ouvert par défaut — dévoile les
  // annonces une par une, donc il règle « une annonce » et n'a rien à faire
  // de « les deux annonces », qu'un autre récit emploie.
  await expect(panneau.getByText("une annonce", { exact: true })).toBeVisible();
  await expect(panneau.getByText("les deux annonces", { exact: true })).toHaveCount(0);

  // Et ça règle vraiment : la teinte écrite ici peint la scène, comme depuis
  // l'onglet Apparence.
  const peinte = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("*")].some((e) => getComputedStyle(e).borderColor === "rgb(255, 0, 0)"),
    );
  expect(await peinte()).toBe(false);
  await panneau.getByRole("textbox", { name: /^ta couleur/ }).fill("rgb(255, 0, 0)");
  await expect.poll(peinte, { timeout: 10_000, message: "la teinte n'a pas atteint la scène" }).toBe(true);

  // On revient aux familles par le même chemin qu'on est venu.
  await panneau.getByRole("button", { name: "Revenir à la liste des blocs" }).click();
  await expect(panneau.getByRole("button", { name: "Temps" })).toBeVisible();
});

/**
 * La course des temps et la courbe se cliquent aussi.
 *
 * Elles n'apparaissent pas sur le cas par défaut : la frise ne se glisse que
 * quand les deux ont juste, la courbe ne ferme que la dernière question. Elles
 * n'avaient donc pas de repère sur la scène, et restaient réglables seulement
 * par les onglets — alors que ce sont justement les deux blocs dont on ne
 * devine pas quel temps les gouverne.
 */
for (const [cas, bloc, titre] of [
  ["Le duel serré", "frise", "la course des temps"],
  ["La dernière", "courbe", "le graph"],
  // Le décompte peignait lui aussi ses deux teintes en dur : on réglait « ta
  // couleur », toute la scène suivait, et l'addition restait bleue.
  ["Le déroulé ordinaire", "decompte", "le décompte des points"],
] as const) {
  test(`${titre} se clique et s'ouvre`, async ({ page }) => {
    await ouvrirLeBanc(page);
    await page.getByLabel("cas joué").selectOption({ label: cas });

    // Jusqu'au bout du scénario : ces deux-là ne se montrent qu'à la fin.
    const piste = page.getByRole("slider", { name: "Position dans le reveal" });
    await piste.fill(String(await piste.getAttribute("max")));

    const cible = page.locator(`[data-bloc="${bloc}"]`).first();
    await expect(cible).toBeVisible({ timeout: 15_000 });
    await cible.click();

    const panneau = page.locator("aside");
    await expect(panneau.getByRole("heading", { name: titre })).toBeVisible({ timeout: 10_000 });
    // Son temps, et celui du scénario affiché — pas un générique.
    await expect(panneau.getByRole("heading", { name: /Ses temps/ })).toBeVisible();

    // Et sa teinte le peint VRAIMENT. Ces deux blocs peignaient leurs couleurs
    // en dur : on pouvait changer la sienne et voir toute la scène suivre,
    // sauf eux. Un panneau ne promet une couleur que si le bloc la lit.
    const peint = () =>
      cible.evaluate((racine) =>
        [racine, ...racine.querySelectorAll("*")].some((e) => {
          const s = getComputedStyle(e as Element);
          return s.backgroundColor === "rgb(255, 0, 0)" || s.color === "rgb(255, 0, 0)";
        }),
      );
    expect(await peint()).toBe(false);
    await panneau.getByRole("textbox", { name: /^ta couleur/ }).fill("rgb(255, 0, 0)");
    await expect.poll(peint, { timeout: 10_000, message: `la teinte n'a pas atteint ${titre}` }).toBe(true);
  });
}

/**
 * Les deux gestes qu'un curseur seul ne donne pas.
 *
 * Un curseur se pousse et ne se repousse jamais tout à fait là où il était :
 * on tâtonne, on s'éloigne, et il n'y a plus de chemin de retour. Et viser
 * 2400 ms au pixel près sur une piste de quatre secondes demande une adresse
 * que personne n'a.
 */
test("un double-clic remet le curseur à son défaut", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByRole("button", { name: "Animations" }).click();

  // Sur une durée, et non sur un décalage : un double-clic CLIQUE aussi le
  // rail, et le centre d'un rail −100…100 tombe pile sur zéro, qui est le
  // défaut d'un décalage. Le test passait alors sans rien prouver. Ici le
  // défaut est 350 sur une plage 0…4000, dont le centre est 2000 : seul le
  // geste peut y ramener.
  const section = groupe(page, "l'entrée par le bas");
  await section.getByLabel("durée").fill("1000");
  await expect(section.getByText("1000 ms")).toBeVisible();

  await section.getByLabel("durée").dblclick();
  // L'affichage fait foi, pas le rail : 350 n'est pas un multiple du pas de
  // 20 ms, donc l'élément rapporterait 340. Le profil, lui, retient 350.
  await expect(section.getByText("350 ms")).toBeVisible();
});

test("un double-clic sur la valeur l'ouvre à la frappe", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByRole("button", { name: "Animations" }).click();

  const section = groupe(page, "l'entrée par le bas");
  await section.getByText("350 ms").dblclick();

  const champ = section.getByLabel(/valeur$/);
  await expect(champ).toBeVisible();
  await champ.fill("1234");
  await champ.press("Enter");

  // C'est l'affichage qui fait foi, et non le curseur : celui-ci a un pas de
  // 20 ms et rapporte 1240. Taper sert précisément à sortir de ce pas — le
  // profil retient 1234, le rail ne sait pas le montrer.
  await expect(section.getByText("1234 ms")).toBeVisible();
});

/**
 * La page ne défile pas ; le panneau, si.
 *
 * On règle en REGARDANT : une scène qui s'échappe par le haut dès qu'on
 * descend chercher un curseur annule tout l'intérêt de l'outil. Le panneau de
 * droite, lui, doit pouvoir défiler — un bloc porte jusqu'à une vingtaine de
 * réglages.
 */
test("seul le panneau défile, jamais la page", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 760 });
  await ouvrirLeBanc(page);

  const debordeLaPage = await page.evaluate(
    () => document.documentElement.scrollHeight - window.innerHeight,
  );
  expect(debordeLaPage).toBeLessThanOrEqual(1);

  // Un bloc aux nombreux réglages : c'est lui qui doit faire défiler l'aside.
  await page.locator('[data-bloc="colonnes"]').first().click();
  await expect(page.locator("aside").getByRole("heading", { name: "les colonnes" })).toBeVisible();

  const aside = await page.locator("aside").evaluate((e) => ({
    deborde: e.scrollHeight > e.clientHeight,
    defilable: getComputedStyle(e).overflowY,
  }));
  expect(aside.defilable).toBe("auto");
  expect(aside.deborde).toBe(true);

  // Et la page, elle, n'a toujours pas bougé.
  expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1);
});

/**
 * Survoler un bloc de la scène désigne le réglage qui le pilote.
 *
 * C'est ce qui justifiait de garder une scène schématique, et c'est
 * maintenant la vraie qui le fait : on cherche un réglage de deux façons, en
 * descendant la liste ou en regardant l'écran et en trouvant que quelque chose
 * traîne.
 */
test("survoler un bloc du vrai projecteur désigne son réglage", async ({ page }) => {
  await ouvrirLeBanc(page);
  const enonce = page.locator('[data-bloc="enonce"]').first();
  await expect(enonce).toBeVisible({ timeout: 20_000 });

  const designes = page.locator(".banc-vise:visible");
  await expect(designes).toHaveCount(0);

  await enonce.hover();
  await expect(designes.first()).toBeVisible({ timeout: 10_000 });
});

/**
 * La scène suit la frise DANS LES DEUX SENS.
 *
 * C'est la promesse du banc : l'endroit où l'on se pose sur la frise décide de
 * ce qu'on voit. Elle ne tenait pas. L'énoncé s'écrivait une fois puis restait
 * écrit — sa machine à écrire tenait sa propre horloge et s'arrêtait à la fin
 * de la frappe, si bien que revenir au début montrait la question entière. Et
 * un sticker décollé ne revenait jamais, même en se replaçant avant son
 * apparition : on ne pouvait plus le revoir sans recharger la page.
 *
 * Deux défauts du même ordre — un état qui avance et ne recule pas — et c'est
 * d'ici qu'ils se voient, puisqu'en partie l'horloge ne recule jamais.
 */
test("l'énoncé se remet à s'écrire quand on remonte la frise", async ({ page }) => {
  await ouvrirLeBanc(page);
  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const total = Number(await piste.getAttribute("max"));

  // Ce qui est VISIBLE, et rien d'autre. Deux choses portent le texte sans
  // s'afficher : la copie hors écran pour qui écoute, et la fin de l'énoncé
  // qui réserve sa place le temps de la frappe (voir MachineAEcrire). Les
  // compter, c'est lire l'énoncé entier dès la première lettre.
  const ecrit = () =>
    page.locator('[data-bloc="enonce"] p').first().evaluate((p) =>
      [...p.childNodes]
        .filter((n) => {
          if (!(n instanceof HTMLElement)) return true;
          return !n.classList.contains("sr-only") && getComputedStyle(n).visibility !== "hidden";
        })
        .map((n) => n.textContent ?? "")
        .join("")
        .trim(),
    );

  await piste.fill("0");
  // Une lettre au plus : celle qui est en train de venir, encore transparente.
  await expect.poll(() => ecrit().then((t) => t.length), { timeout: 10_000 }).toBeLessThanOrEqual(1);

  // ET ELLE Y RESTE. La machine à écrire comble l'attente entre deux nouvelles
  // du serveur en extrapolant sur sa propre horloge — ce qu'il faut en partie,
  // et ce qui, ici, écrivait l'énoncé tout seul : on se plaçait au début du
  // reveal, on regardait ailleurs, et six secondes plus tard il était entier
  // sans que la frise ait bougé. Assez d'attente pour que la frappe ait eu le
  // temps de courir.
  await page.waitForTimeout(2500);
  expect((await ecrit()).length, "l'énoncé s'écrit tout seul, horloge arrêtée").toBeLessThanOrEqual(1);

  await piste.fill(String(total));
  await expect.poll(() => ecrit().then((t) => t.length), { timeout: 10_000 }).toBeGreaterThan(20);

  // Et le retour, qui est tout l'objet de ce test.
  await piste.fill("0");
  await expect
    .poll(() => ecrit().then((t) => t.length), { timeout: 10_000, message: "l'énoncé est resté écrit" })
    .toBeLessThanOrEqual(1);
});

test("le sticker suit la frise, et un clic ne le fait pas disparaître", async ({ page }) => {
  await ouvrirLeBanc(page);
  // « Dernière question ! » n'existe que sur la dernière question du duel.
  await page.getByLabel("cas joué").selectOption({ label: "La dernière" });

  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  // Un repère et un seul. La carte est rendue plusieurs fois pendant un
  // décollement — ce qui reste collé, le rabat — et le repère vivait DEDANS :
  // le Banc dessinait des contours superposés, et un parcours qui visait le
  // sticker choisissait parmi plusieurs éléments, ce qui l'a déjà rendu vert
  // sur du code faux. Il est sur le bouton, qui n'existe qu'une fois.
  //
  // L'annonce seule : le profil servi empile les stickers de jeu, qui restent
  // à l'écran quand la frise avance — celui du verdict y serait encore.
  const stickers = page.locator('[data-bloc="stickers"][aria-label^="Dernière question !"]');

  await piste.fill("0");
  await expect.poll(() => stickers.count(), { timeout: 15_000 }).toBe(1);

  // Un clic ne l'emporte pas. Il le décollait — or cliquer un bloc est
  // justement le geste qui ouvre ses réglages : on perdait ce qu'on venait de
  // désigner, pour toute la session.
  await stickers.click({ force: true });
  await page.waitForTimeout(1200);
  expect(await stickers.count(), "le clic a décollé le sticker").toBe(1);

  // Et la frise décide : plus loin il n'est plus là, au retour il revient.
  await piste.fill(String(Number(await piste.getAttribute("max"))));
  await expect.poll(() => stickers.count(), { timeout: 10_000 }).toBe(0);
  await piste.fill("0");
  await expect
    .poll(() => stickers.count(), { timeout: 10_000, message: "le sticker n'est jamais revenu" })
    .toBe(1);
});

/**
 * Un temps du scénario réglé au banc décale vraiment la scène.
 *
 * `revealScript` prend `reglage.temps` en second argument, avec un défaut
 * pour les appels directs des tests unitaires. L'appel du composant
 * l'omettait : le curseur tournait, `reglage.temps` changeait bien dans
 * l'état du Banc, mais le scénario donné à la scène retombait toujours sur
 * REGLAGE_ACTIF.temps, figé. On mesure ici la fenêtre de « Dernière
 * question ! », pas sa valeur affichée — un curseur qui bouge ne prouve rien,
 * seule la scène en est la preuve.
 */
test("le temps de « Dernière question ! » réglé au banc décale la scène", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByLabel("cas joué").selectOption({ label: "La dernière" });

  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  // L'annonce seule — voir « le sticker suit la frise » : les stickers de jeu,
  // empilés, restent à l'écran.
  const stickers = page.locator('[data-bloc="stickers"][aria-label^="Dernière question !"]');

  await page.getByRole("button", { name: "Temps", exact: true }).click();
  const curseur = page.getByLabel("« Dernière question ! »", { exact: true });
  const depart = Number(await curseur.inputValue());

  // Juste après la fenêtre par défaut : le sticker est déjà parti.
  const bord = depart + 500;
  await piste.fill(String(bord));
  await expect.poll(() => stickers.count(), { timeout: 10_000 }).toBe(0);

  // On allonge la fenêtre bien au-delà de ce bord, sans toucher à la piste.
  await curseur.fill(String(bord + 3000));
  await expect
    .poll(() => stickers.count(), { timeout: 10_000, message: "le temps réglé n'a pas atteint la scène" })
    .toBe(1);
});

/**
 * « Pari perdu » se colle du côté de celui qui a perdu son pari.
 *
 * Il tombait au centre, au-dessus des deux colonnes : rien ne disait de qui
 * il parlait sans lire son bandeau. Dans le cas ouvert par défaut, c'est
 * toi qui as perdu — ta colonne est à gauche.
 */
test("« Pari perdu » se colle sur la colonne de celui qui a perdu", async ({ page }) => {
  await ouvrirLeBanc(page);
  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const sticker = page.locator('[data-bloc="stickers"]');
  const total = Number(await piste.getAttribute("max"));
  for (let t = 0; t <= total && (await sticker.count()) === 0; t += 250) await piste.fill(String(t));
  await expect(sticker).toHaveCount(1);
  await expect(sticker).toContainText("Pari perdu");
  // Par rapport à la colonne du projecteur, pas à la fenêtre : au Banc la scène
  // n'est pas centrée dans la page, et centré ou non, un sticker y paraîtrait
  // « à gauche ».
  const boite = await sticker.boundingBox();
  const colonne = await page.locator("[data-reveal]").boundingBox();
  const milieu = colonne ? colonne.x + colonne.width / 2 : 0;
  expect(boite && boite.x + boite.width / 2 < milieu - 40, "le sticker n'est pas du côté de celui qui a perdu").toBe(true);
});

/**
 * Le sticker ne s'efface pas tout seul sous une horloge arrêtée.
 *
 * Son animation d'entrée FINIT à opacité zéro — elle raconte toute la vie de
 * la carte, apparition, pause, effacement — et elle courait sur l'horloge du
 * navigateur. En partie c'est ce qu'il faut. Au Banc, où l'on s'arrête
 * justement pour regarder, la carte s'effaçait deux secondes et demie après
 * s'être posée, frise immobile : on réglait un sticker qui n'était plus là.
 *
 * Compter les éléments ne l'attrape pas — la carte reste montée, c'est son
 * opacité qui tombe. Ce test regarde donc ce qu'on voit, pas ce qui existe.
 */
test("le sticker ne s'efface pas tout seul quand la frise est à l'arrêt", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByLabel("cas joué").selectOption({ label: "La dernière" });

  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const sticker = page.locator('[data-bloc="stickers"]');

  // Une graduation APRÈS l'entrée de la carte : à zéro, elle est à la première
  // image de son apparition, donc encore transparente — et c'est juste, puisque
  // c'est là que la frise est posée.
  await piste.fill("600");
  await expect.poll(() => sticker.count(), { timeout: 15_000 }).toBe(1);
  await expect
    .poll(() => sticker.evaluate((el) => Number(getComputedStyle(el).opacity)), { timeout: 10_000 })
    .toBeGreaterThan(0.9);

  // Plus que la durée de l'animation (2,4 s par défaut), sans toucher à la
  // frise : ce qui était visible doit le rester.
  await page.waitForTimeout(3500);
  const opacite = await sticker.evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(opacite, "le sticker s'est effacé alors que la frise n'avait pas bougé").toBeGreaterThan(0.9);
});

/**
 * Une fenêtre plus courte que l'animation ne coupe plus le sticker en plein
 * fondu.
 *
 * Bug trouvé en lisant le code : l'entrée et la sortie du sticker sont la
 * MÊME animation CSS, à durée fixe (2,4 s par défaut). Tant que la fenêtre
 * qu'on lui réserve dure plus longtemps que cette animation, rien ne se voit —
 * la carte est déjà invisible quand elle se démonte. Mais la raccourcir sous
 * la durée de l'animation, ce que « la place gardée au sticker » invite
 * justement à faire, démontait la carte EN PLEIN MILIEU de son fondu : une
 * carte à pleine opacité qui disparaît d'un coup, sans transition.
 */
test("une fenêtre plus courte que l'animation ne coupe plus le sticker en plein fondu", async ({ page }) => {
  await ouvrirLeBanc(page);
  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const sticker = page.locator('[data-bloc="stickers"]');
  const total = Number(await piste.getAttribute("max"));

  // L'annonce du verdict s'ouvre au milieu du scénario, à un temps qui dépend
  // du récit tiré par défaut : on le découvre en balayant la frise, plutôt
  // que de supposer une valeur qui se déréglerait au premier récit changé.
  let debut = -1;
  for (let t = 0; t <= total; t += 250) {
    await piste.fill(String(t));
    if (await sticker.count() > 0) {
      debut = t;
      break;
    }
  }
  expect(debut, "le sticker d'annonce ne s'ouvre jamais sur ce scénario").toBeGreaterThanOrEqual(0);

  // Bien plus court que les 2,4 s de l'animation : la fenêtre du sticker, à ce
  // nombre-là, se fermerait avant même que l'entrée n'ait fini de jouer.
  await sticker.first().click();
  await page.locator("aside").getByLabel("la place gardée au sticker").fill("200");

  // Une image bien après la fenêtre réglée (200 ms), mais dans les 2,4 s que
  // l'animation prend de toute façon : sans le plancher, la carte aurait déjà
  // été démontée ici, à pleine opacité.
  await piste.fill(String(debut + 900));
  await expect.poll(() => sticker.count(), { timeout: 10_000, message: "la fenêtre raccourcie a démonté la carte trop tôt" }).toBe(1);
  await expect
    .poll(() => sticker.evaluate((el) => Number(getComputedStyle(el).opacity)), { timeout: 10_000 })
    .toBeGreaterThan(0.9);
});

/**
 * « Reste indéfiniment » empêche le sticker de se décoller tout seul — même
 * bien après que son animation, et la fenêtre qui lui est réservée, ont fini.
 */
test("« reste indéfiniment » empêche le sticker de se décoller tout seul", async ({ page }) => {
  await ouvrirLeBanc(page);
  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const sticker = page.locator('[data-bloc="stickers"]');
  const total = Number(await piste.getAttribute("max"));

  let debut = -1;
  for (let t = 0; t <= total; t += 250) {
    await piste.fill(String(t));
    if (await sticker.count() > 0) {
      debut = t;
      break;
    }
  }
  expect(debut, "le sticker d'annonce ne s'ouvre jamais sur ce scénario").toBeGreaterThanOrEqual(0);

  await sticker.first().click();
  await page.locator("aside").getByLabel(/reste indéfiniment/).check();

  // Loin après la fenêtre par défaut (5 s) : sans la case cochée, la carte
  // aurait fini par se démonter depuis longtemps.
  await piste.fill(String(Math.min(total, debut + 8000)));
  await expect.poll(() => sticker.count(), { timeout: 10_000, message: "le sticker s'est décollé malgré « indéfiniment »" }).toBe(1);
});

/**
 * L'empilement : les stickers non décollés restent d'une question à l'autre
 * et s'accumulent, au lieu que le suivant remplace le précédent.
 *
 * Le Banc garde le même `DuelReveal` monté d'une question à l'autre — seul
 * l'index change — ce qui est justement ce qui permet à la pile de survivre
 * au changement de question, comme dans un vrai duel qui enchaîne ses cartes.
 */
test("les stickers non décollés s'empilent d'une question à l'autre", async ({ page }) => {
  await ouvrirLeBanc(page);
  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const sticker = page.locator('[data-bloc="stickers"]');
  const precedente = page.getByRole("button", { name: "‹" });
  const suivante = page.getByRole("button", { name: "›" });

  // Loin de la dernière question du cas ouvert par défaut : « Dernière
  // question ! » a sa propre carte, indépendante de la pile, et viendrait
  // fausser le compte. Les deux premières de l'échauffement n'ont que
  // l'annonce du verdict.
  while (await precedente.isEnabled()) await precedente.click();

  // Scanne la frise jusqu'à voir au moins `n` stickers empilés — et non
  // seulement « au moins un », qui serait déjà vrai dès t=0 une fois la
  // première carte empilée : elle reste à l'écran pendant qu'on cherche
  // l'ouverture de la seconde.
  const avanceJusqua = async (n: number) => {
    const total = Number(await piste.getAttribute("max"));
    for (let t = 0; t <= total; t += 250) {
      await piste.fill(String(t));
      if ((await sticker.count()) >= n) return t;
    }
    throw new Error(`jamais ${n} sticker(s) à l'écran sur cette question`);
  };

  await avanceJusqua(1);
  await sticker.first().click();
  await page.locator("aside").getByLabel(/s'empile d'une question à l'autre/).check();
  await expect.poll(() => sticker.count(), { timeout: 10_000 }).toBe(1);

  // La question suivante remet la frise à zéro : il faut rouvrir sa propre
  // fenêtre, mais la carte de la précédente doit rester là où on l'a laissée.
  await suivante.click();
  await avanceJusqua(2);
  expect(await sticker.count(), "les stickers ne se sont pas empilés").toBe(2);
});

/**
 * Chaque bloc choisit son entrée dans un catalogue.
 *
 * Elle était écrite dans le composant : le rideau pour l'énoncé, la chute
 * pour le décompte, rien pour le tableau. Le choix doit atteindre la scène —
 * et laisser le placement du bloc là où on l'a réglé.
 */
test("une entrée choisie au Banc anime le bloc, sans perdre son placement", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByRole("button", { name: "Blocs" }).click();
  await page.getByRole("button", { name: /le tableau des scores/ }).click();

  const panneau = page.locator("aside");
  await panneau.getByLabel("décalage vertical").fill("40");
  await panneau.getByRole("group", { name: /Entrée/ }).getByRole("button", { name: "zoom", exact: true }).click();

  const tableau = page.locator('[data-bloc="tableau"]').first();
  await expect
    .poll(() => tableau.evaluate((e) => getComputedStyle(e).animationName), { message: "l'entrée n'a pas atteint le bloc" })
    .toBe("duel-entree-zoom");
  // L'animation finie, le placement est toujours là.
  await page.waitForTimeout(800);
  expect(await tableau.evaluate((e) => getComputedStyle(e).transform)).not.toBe("none");

  // Et « d'origine » la retire.
  await panneau.getByRole("button", { name: "d'origine" }).click();
  await expect.poll(() => tableau.evaluate((e) => getComputedStyle(e).animationName)).toBe("none");
});

/**
 * Les stickers ont une rareté, comme des cartes à collectionner.
 *
 * Tirée au hasard en partie ; au Banc on la force pour la régler. Ce qu'on
 * vérifie : la rareté choisie atteint la carte, sa marque s'affiche, et le
 * reflet bouge vraiment — c'est une animation de propriétés personnalisées,
 * qui ne glissent que si elles sont déclarées par `@property`.
 */
test("une rareté forcée au Banc habille le sticker, et son reflet se balance", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByLabel("cas joué").selectOption({ label: "La dernière" });
  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  await piste.fill("900");
  await page.locator('[data-bloc="stickers"]').first().click();

  const panneau = page.locator("aside");
  await panneau.getByLabel(/ne pas le laisser disparaître/).check();
  await panneau.getByRole("group", { name: "Rareté des stickers" }).getByRole("button", { name: /légendaire/ }).click();

  const carte = page.locator('[data-bloc="stickers"] .candy-stinger').first();
  await expect(carte).toHaveClass(/sticker--legendaire/);
  await expect(carte.locator(".sticker-marque")).toContainText("légendaire");

  const reflet = carte.locator(".sticker-reflet");
  const x = () => reflet.evaluate((e) => getComputedStyle(e).getPropertyValue("--reflet-x").trim());
  const avant = await x();
  await page.waitForTimeout(700);
  expect(await x(), "le reflet ne bouge pas").not.toBe(avant);

  // Commune : ni reflet, ni marque.
  await panneau.getByRole("group", { name: "Rareté des stickers" }).getByRole("button", { name: "commune", exact: true }).click();
  await expect(carte).toHaveClass(/sticker--commune/);
  await expect(carte.locator(".sticker-reflet")).toHaveCount(0);
  await expect(carte.locator(".sticker-marque")).toHaveCount(0);
});

/**
 * Le placement d'un bloc peut aussi s'incliner — pas seulement se décaler ou
 * s'agrandir. Les macarons avaient déjà une rotation ; les autres blocs de la
 * scène n'en avaient aucune.
 */
test("incliner un bloc le fait vraiment tourner sur la scène", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.locator('[data-bloc="enonce"]').first().click();

  const enonce = page.locator('[data-bloc="enonce"]').first();
  const transforme = () => enonce.evaluate((e) => getComputedStyle(e).transform);
  expect(await transforme()).toBe("none");

  await page.locator("aside").getByLabel("inclinaison").fill("20");
  await expect
    .poll(transforme, { timeout: 10_000, message: "l'inclinaison n'a pas atteint la scène" })
    .not.toBe("none");
});

/**
 * La course et le décompte se parcourent, comme le reste de la scène.
 *
 * Ces deux blocs ont une durée à eux : quatre secondes de course, deux de plus
 * pour l'addition qui s'écrit terme à terme — 36 % de la durée d'une question.
 * Ils s'animaient depuis leur montage, une boucle d'images pour l'une et un
 * délai CSS pour l'autre, si bien que tirer le curseur dessus ne montrait que
 * le début en arrivant puis la fin. Dans la page même qui règle leur rythme.
 *
 * Ce qu'on vérifie n'est pas qu'ils bougent — une animation qui tourne bouge
 * aussi — mais qu'une graduation donne TOUJOURS la même image. C'est la
 * différence entre une frise qui commande et une frise qui déclenche.
 */
test("la course et le décompte se laissent parcourir à la frise", async ({ page }) => {
  await ouvrirLeBanc(page);
  // Les deux ont juste : le seul cas où la course se glisse dans le scénario.
  await page.getByLabel("cas joué").selectOption({ label: "Le duel serré" });

  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  // La piste avance par pas de 50 ms : une valeur entre deux crans est refusée.
  const max = Math.floor(Number(await piste.getAttribute("max")) / 50) * 50;
  const poser = async (ms: number) => {
    await piste.fill(String(ms));
    await page.waitForTimeout(150);
  };
  const frise = page.locator('[data-bloc="frise"]');
  const chrono = async () => (await frise.innerText()).replace(/\s+/g, " ");
  const termes = page.locator('[data-bloc="decompte"] .bg-accent');

  // Où la course commence, sans présumer du découpage du scénario : il dépend
  // du profil actif, et le Banc sert justement à le changer.
  const pas = Math.round(max / 20 / 50) * 50;
  let debutDeLaCourse = 0;
  for (let ms = 0; ms <= max; ms += pas) {
    await poser(ms);
    if (await frise.isVisible()) {
      debutDeLaCourse = ms;
      break;
    }
  }
  expect(debutDeLaCourse, "la course ne s'est jamais montrée").toBeGreaterThan(0);

  // Un cran dans la course : ni son départ, ni son arrivée.
  const dedans = debutDeLaCourse + pas;
  await poser(dedans);
  const aLAller = await chrono();
  await poser(max);
  const aLArrivee = await chrono();
  await poser(dedans);
  const auRetour = await chrono();

  expect(aLAller, "la course était déjà finie au premier cran").not.toEqual(aLArrivee);
  expect(auRetour, "revenir au même cran ne redonne pas la même image").toEqual(aLAller);

  // Le décompte, lui, se compte : ses termes arrivent l'un après l'autre, et
  // la frise doit pouvoir s'arrêter entre deux.
  const comptes = new Set<number>();
  for (let ms = 0; ms <= max; ms += pas) {
    await poser(ms);
    const n = await termes.count();
    if (n > 0) comptes.add(n);
  }
  expect(comptes.size, `l'addition s'écrit d'un bloc : ${[...comptes].join(" | ")}`).toBeGreaterThan(1);
});

/**
 * Les macarons n'ont qu'un panneau, comme les neuf autres blocs.
 *
 * Ils en avaient deux, et chacun masquait l'autre : cliquer un macaron sur la
 * scène ouvrait son catalogue — emoji, côté, déclencheur — et refermait le
 * panneau du bloc ; le choisir dans la liste des blocs ouvrait sa taille et
 * son animation, et masquait le catalogue. Le même objet, deux jeux de
 * réglages, jamais ensemble : on réglait la moitié qu'on avait sous la main.
 */
test("les macarons n'ont qu'un panneau, qu'on les clique ou qu'on les liste", async ({ page }) => {
  await ouvrirLeBanc(page);
  // Deux questions gagnées avant celle-ci : la série tient, donc son macaron
  // est collé sur la scène et se laisse cliquer.
  await page.getByLabel("cas joué").selectOption({ label: "Le duel serré" });

  const panneau = page.locator("aside");
  const macaron = page.locator('[data-bloc="macarons"]').first();
  await expect(macaron).toBeVisible({ timeout: 15_000 });

  // Par la scène.
  await macaron.click();
  await expect(panneau.getByRole("heading", { name: "les macarons" })).toBeVisible({ timeout: 10_000 });
  await expect(panneau.getByRole("button", { name: "+ Nouveau" })).toBeVisible();

  // Par la liste des blocs — et l'on doit arriver au même endroit.
  await panneau.getByRole("button", { name: "Revenir à la liste des blocs" }).click();
  await panneau.getByRole("button", { name: "Blocs" }).click();
  await panneau.getByRole("button", { name: "les macarons" }).click();
  await expect(panneau.getByRole("heading", { name: "les macarons" })).toBeVisible({ timeout: 10_000 });
  await expect(panneau.getByRole("button", { name: "+ Nouveau" })).toBeVisible();
});

/**
 * Le temps de réponse ne se lit que dans la course.
 *
 * Il s'affichait aussi au pied de chaque colonne de joueur, sous la réponse —
 * deux endroits pour la même information, et le plus discret des deux arrivait
 * juste avant celui qui en fait un événement. La course le dit mieux : deux
 * coureurs partent ensemble, et le premier arrêté est le plus rapide.
 */
test("le temps de réponse ne s'affiche que dans la course", async ({ page }) => {
  await ouvrirLeBanc(page);
  // Les deux ont juste : le seul cas où la course se glisse dans le scénario.
  await page.getByLabel("cas joué").selectOption({ label: "Le duel serré" });

  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const max = Math.floor(Number(await piste.getAttribute("max")) / 50) * 50;
  const pas = Math.round(max / 12 / 50) * 50;
  const colonnes = page.locator('[data-bloc="colonnes"]');

  let vuLaCourse = "";
  for (let ms = 0; ms <= max; ms += pas) {
    await piste.fill(String(ms));
    await page.waitForTimeout(120);
    // Nulle part, à aucun temps du scénario.
    if (await colonnes.first().isVisible()) {
      expect(await colonnes.first().innerText(), `à ${ms} ms, la colonne annonce le temps`).not.toContain("Répondu en");
    }
    const frise = page.locator('[data-bloc="frise"]');
    if (await frise.isVisible()) vuLaCourse = await frise.innerText();
  }

  expect(vuLaCourse, "la course ne s'est jamais montrée").not.toEqual("");
  expect(vuLaCourse.replace(/\s+/g, " ")).toMatch(/a été plus rapide de/);
});

/**
 * Les points se lisent dans des bulles, et nulle part ailleurs.
 *
 * La course annonçait « +1 » dans sa conclusion : un point donné à un endroit
 * qui raconte le temps, alors que le décompte juste en dessous existe pour
 * dire d'où viennent les points. Il n'y est plus, et le décompte porte tous
 * les siens de la même façon — une pastille de couleur par terme.
 */
test("les points du décompte sont des pastilles, et la course n'en donne plus", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByLabel("cas joué").selectOption({ label: "Le duel serré" });

  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const max = Math.floor(Number(await piste.getAttribute("max")) / 50) * 50;
  await piste.fill(String(max));
  await page.waitForTimeout(400);

  // La course ne donne plus de point : elle dit qui, et de combien.
  const frise = page.locator('[data-bloc="frise"]');
  await expect(frise).toBeVisible({ timeout: 15_000 });
  const course = (await frise.innerText()).replace(/\s+/g, " ");
  expect(course).toMatch(/a été plus rapide de/);
  expect(course, "la course distribue encore des points").not.toMatch(/\+1\b/);

  // Chaque terme du décompte porte sa valeur dans une pastille peinte.
  const decompte = page.locator('[data-bloc="decompte"]');
  await expect(decompte).toBeVisible({ timeout: 15_000 });
  // Les feuilles seulement : l'enveloppe du total porte le même texte que la
  // pastille qu'elle contient, et n'a pas à être peinte elle-même.
  const fonds = await decompte.locator("span").evaluateAll((spans) =>
    spans
      .filter((s) => s.children.length === 0 && /^[+−]\d+$/.test((s.textContent ?? "").trim()))
      .map((s) => getComputedStyle(s).backgroundColor),
  );
  expect(fonds.length, "aucune valeur de point dans le décompte").toBeGreaterThan(2);
  expect(
    fonds.filter((f) => f === "rgba(0, 0, 0, 0)" || f === "transparent"),
    "des points sont écrits sans pastille",
  ).toEqual([]);
});

/**
 * Le graphe nomme son croisement, et se laisse survoler.
 *
 * Il ressemblait à un graphique de tableur posé au milieu d'un jeu : le
 * croisement — le seul événement qu'il existe pour montrer — n'était qu'un
 * trait pointillé anonyme, et rien ne donnait le détail d'une question.
 */
test("le graphe nomme le dépassement et répond au survol", async ({ page }) => {
  await ouvrirLeBanc(page);
  // Ce cas renverse la partie : c'est celui qui fait paraître la courbe.
  await page.getByLabel("cas joué").selectOption({ label: "Le dépassement" });

  const piste = page.getByRole("slider", { name: "Position dans le reveal" });
  const max = Math.floor(Number(await piste.getAttribute("max")) / 50) * 50;
  await piste.fill(String(max));

  const courbe = page.locator('[data-bloc="courbe"]');
  await expect(courbe).toBeVisible({ timeout: 15_000 });
  await expect(courbe.getByText(/passe devant/)).toBeVisible({ timeout: 10_000 });

  // Le survol désigne une question et donne les deux totaux.
  const boite = (await courbe.locator("svg").boundingBox())!;
  await page.mouse.move(boite.x + boite.width * 0.45, boite.y + boite.height * 0.5);
  await expect(courbe.getByText(/^Question \d+$/)).toBeVisible({ timeout: 10_000 });
});

/**
 * Les profils ne s'écrivent que sur un poste de développement.
 *
 * Le serveur refusait l'écriture en production, mais les boutons restaient
 * cliquables, et Next masque en production le message d'une action qui lève :
 * on lisait une erreur générique en anglais à la place de la raison. Les
 * parcours tournent sur `next start` — donc en production, là où ça se voyait.
 */
test("en production, les boutons d'écriture des profils sont grisés, et le disent", async ({ page }) => {
  await ouvrirLeBanc(page);
  await page.getByRole("button", { name: "Profils", exact: true }).click();
  await page.getByLabel("Nom du nouveau profil").fill("essai-du-parcours");
  await expect(page.getByRole("button", { name: "Écrire", exact: true })).toBeDisabled();
  await expect(page.getByText(/ne s'écrivent que sur un poste de développement/)).toBeVisible();
});
