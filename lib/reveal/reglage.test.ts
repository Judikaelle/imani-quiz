import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fusionner, REGLAGE_ACTIF, REGLAGE_DEFAUT } from "./reglage";

const RACINE = join(import.meta.dirname, "..", "..");

describe("fusionner — un profil incomplet retombe sur le défaut", () => {
  it("rend le défaut quand on ne lui donne rien", () => {
    assert.deepEqual(fusionner({}), REGLAGE_DEFAUT);
    assert.deepEqual(fusionner(null), REGLAGE_DEFAUT);
    assert.deepEqual(fusionner("pas un profil"), REGLAGE_DEFAUT);
  });

  it("ne prend que ce que le profil règle vraiment", () => {
    // L'usage visé : un profil qui ne touche que trois durées, écrit à la
    // main, sans avoir à recopier les vingt autres.
    const r = fusionner({ temps: { question: 9000 } });
    assert.equal(r.temps.question, 9000);
    assert.equal(r.temps.verdict, REGLAGE_DEFAUT.temps.verdict);
    assert.equal(r.temps.mise, REGLAGE_DEFAUT.temps.mise);
    assert.deepEqual(r.stickers, REGLAGE_DEFAUT.stickers);
  });

  it("écarte les durées impossibles plutôt que de casser le projecteur", () => {
    // Un fichier édité à la main est un fichier qu'on peut abîmer. Une durée
    // négative ferait reculer l'horloge partagée des deux joueurs.
    const r = fusionner({
      temps: { question: -500, verdict: "beaucoup", points: Number.NaN, frise: 999_999 },
    });
    assert.equal(r.temps.question, REGLAGE_DEFAUT.temps.question);
    assert.equal(r.temps.verdict, REGLAGE_DEFAUT.temps.verdict);
    assert.equal(r.temps.points, REGLAGE_DEFAUT.temps.points);
    assert.equal(r.temps.frise, REGLAGE_DEFAUT.temps.frise);
  });
});

describe("fusionner — les tailles", () => {
  it("un brouillon d'avant les tailles retombe sur les tailles d'origine", () => {
    // Le cas qui compte : Tony et Pierre ont chacun un brouillon enregistré
    // avant que la section existe. Sans ce repli, le Banc lirait
    // `reglage.apparence[cle]` sur `undefined` et ne s'ouvrirait plus du tout.
    // Vu rouge en retirant la section `apparence` du retour de `fusionner`.
    const avantLesTailles: Record<string, unknown> = { ...REGLAGE_DEFAUT, temps: { ...REGLAGE_DEFAUT.temps, question: 9000 } };
    delete avantLesTailles.apparence;
    const r = fusionner(avantLesTailles);
    assert.deepEqual(r.apparence, REGLAGE_DEFAUT.apparence);
    assert.equal(r.temps.question, 9000, "le reste du brouillon est gardé");
  });

  it("garde une taille raisonnable telle qu'on l'a réglée", () => {
    const r = fusionner({ apparence: { macaronPx: 120, enonceTexte: 1.4 } });
    assert.equal(r.apparence.macaronPx, 120);
    assert.equal(r.apparence.enonceTexte, 1.4);
    assert.equal(r.apparence.colonnesTexte, REGLAGE_DEFAUT.apparence.colonnesTexte, "ce qui n'est pas réglé reste d'origine");
  });

  it("écarte une taille qui rendrait l'écran illisible ou cassé", () => {
    // Un fichier édité à la main peut porter n'importe quoi : un macaron de
    // 5 px disparaît, un texte à ×9 déborde du cadre et pousse le tableau hors
    // de l'écran.
    const r = fusionner({
      apparence: { macaronPx: 5, macaronTexte: 9, enonceTexte: "grand", colonnesTexte: Number.NaN },
    });
    assert.deepEqual(r.apparence, REGLAGE_DEFAUT.apparence);
    assert.equal(fusionner({ apparence: { macaronPx: 999 } }).apparence.macaronPx, REGLAGE_DEFAUT.apparence.macaronPx);
  });

  it("arrondit plutôt que de garder le bruit d'un curseur", () => {
    // Un curseur rend 1.2300000000000002 ; enregistré tel quel, le profil
    // devient illisible à la relecture et deux profils égaux ne se comparent
    // plus.
    const r = fusionner({ apparence: { macaronPx: 97.6, enonceTexte: 1.23456 } });
    assert.equal(r.apparence.macaronPx, 98);
    assert.equal(r.apparence.enonceTexte, 1.23);
  });
});

describe("fusionner — les macarons", () => {
  const bon = {
    id: "essai", emoji: "⚡", texte: "au buzzer", tone: "var(--candy-p1)",
    quand: { variable: "ecartTempsMs", operateur: "<=", valeur: 300 },
    cible: "les-deux",
    apparition: { groupe: 2, delaiMs: 200, animation: "duel-slam" },
    position: { x: 6, y: 40, rotation: -6 },
  };

  it("garde un macaron bien formé tel quel", () => {
    const r = fusionner({ macarons: [bon] });
    assert.equal(r.macarons.length, 1);
    assert.equal(r.macarons[0].id, "essai");
    assert.equal(r.macarons[0].quand.valeur, 300);
    assert.equal(r.macarons[0].apparition.animation, "duel-slam");
  });

  it("écarte un macaron dont la condition ne veut rien dire", () => {
    // Une variable qui n'existe pas ne doit pas faire tomber le projecteur au
    // milieu d'un duel : le macaron saute, le reste du profil tient.
    const r = fusionner({ macarons: [{ ...bon, id: "faux", quand: { variable: "lalune", operateur: ">=", valeur: 1 } }, bon] });
    assert.deepEqual(r.macarons.map((m) => m.id), ["essai"]);
  });

  it("écarte un macaron sans identité", () => {
    const r = fusionner({ macarons: [{ ...bon, id: "" }, bon] });
    assert.equal(r.macarons.length, 1);
  });

  it("répare ce qui peut l'être plutôt que de tout jeter", () => {
    const r = fusionner({ macarons: [{ ...bon, cible: "personne", tone: "rouge", apparition: { groupe: 12 } }] });
    assert.equal(r.macarons[0].cible, "les-deux");
    assert.equal(r.macarons[0].tone, "var(--candy-gold)");
    assert.equal(r.macarons[0].apparition.groupe, 2);
  });

  it("ne laisse jamais un catalogue vide", () => {
    // Un profil dont tous les macarons sont abîmés rend le catalogue par
    // défaut : mieux vaut la série d'hier que plus rien du tout.
    const r = fusionner({ macarons: [{ id: "", emoji: "x" }] });
    assert.deepEqual(r.macarons, REGLAGE_DEFAUT.macarons);
  });

  it("relit un brouillon qui appelait encore les stickers « cartons »", () => {
    // Le bloc a changé de nom, et un brouillon vit dans le navigateur de qui
    // réglait le projecteur la veille. Sans repli, ses valeurs retomberaient
    // au défaut en silence — c'est-à-dire qu'on lui effacerait son travail
    // sans le lui dire, ce qui est la pire façon de renommer quelque chose.
    const r = fusionner({
      cartons: { fenetreMs: 4200, frappeDebutMs: 900, frappeFenetreMs: 7000 },
      placements: { carton: { dx: 12, dy: -8, echelle: 1.25 } },
    });
    assert.deepEqual(r.stickers, {
      fenetreMs: 4200,
      frappeDebutMs: 900,
      frappeFenetreMs: 7000,
      dureeIllimitee: false,
      empileALaQuestion: false,
      rarete: "aleatoire",
      vinyle: "blanc",
    });
    assert.deepEqual(r.placements.stickers, { dx: 12, dy: -8, echelle: 1.25, rotation: -4 });
  });

  it("préfère le nom d'aujourd'hui quand un brouillon porte les deux", () => {
    const r = fusionner({
      cartons: { fenetreMs: 4200 },
      stickers: { fenetreMs: 3000 },
    });
    assert.equal(r.stickers.fenetreMs, 3000);
  });
});

describe("fusionner — le vinyle des stickers", () => {
  it("un profil d'avant le réglage garde le vinyle blanc", () => {
    assert.equal(fusionner({ stickers: { fenetreMs: 3000 } }).stickers.vinyle, "blanc");
  });

  it("garde le transparent, et remplace ce qui n'est pas un vinyle", () => {
    assert.equal(fusionner({ stickers: { vinyle: "transparent" } }).stickers.vinyle, "transparent");
    assert.equal(fusionner({ stickers: { vinyle: "papier" } }).stickers.vinyle, "blanc");
  });
});

describe("fusionner — durée illimitée et empilement des stickers", () => {
  it("un brouillon d'avant ces deux cases retombe sur le comportement d'aujourd'hui", () => {
    // Vu rouge en retirant `dureeIllimitee`/`empileALaQuestion` du retour de
    // `fusionner` : un profil enregistré la veille perdrait sinon la place
    // qu'il réservait au sticker, ou pire, verrait ses cartes s'empiler sans
    // qu'on l'ait demandé.
    const r = fusionner({ stickers: { fenetreMs: 3000 } });
    assert.equal(r.stickers.dureeIllimitee, false);
    assert.equal(r.stickers.empileALaQuestion, false);
  });

  it("garde les deux cases telles qu'on les a cochées", () => {
    const r = fusionner({ stickers: { dureeIllimitee: true, empileALaQuestion: true } });
    assert.equal(r.stickers.dureeIllimitee, true);
    assert.equal(r.stickers.empileALaQuestion, true);
  });

  it("écarte une valeur qui n'est pas un booléen", () => {
    const r = fusionner({ stickers: { dureeIllimitee: "oui", empileALaQuestion: 1 } });
    assert.equal(r.stickers.dureeIllimitee, REGLAGE_DEFAUT.stickers.dureeIllimitee);
    assert.equal(r.stickers.empileALaQuestion, REGLAGE_DEFAUT.stickers.empileALaQuestion);
  });
});

describe("fusionner — incliner un placement", () => {
  it("garde une inclinaison raisonnable telle qu'on l'a réglée", () => {
    const r = fusionner({ placements: { enonce: { rotation: 12 } } });
    assert.equal(r.placements.enonce.rotation, 12);
  });

  it("écarte une inclinaison qui dépasserait le tour", () => {
    const r = fusionner({ placements: { enonce: { rotation: 400 } } });
    assert.equal(r.placements.enonce.rotation, REGLAGE_DEFAUT.placements.enonce.rotation);
  });

  it("un brouillon d'avant l'inclinaison retombe sur celle du sticker posé à la main", () => {
    const r = fusionner({ placements: { stickers: { dx: 3 } } });
    assert.equal(r.placements.stickers.rotation, REGLAGE_DEFAUT.placements.stickers.rotation);
  });
});

describe("profils-reveal/actif.json — celui que le jeu sert", () => {
  const brut = JSON.parse(readFileSync(join(RACINE, "profils-reveal", "actif.json"), "utf8"));

  it("est un JSON qui se fusionne sans rien perdre", () => {
    const r = fusionner(brut);
    // Les durées et les stickers doivent traverser le fichier à l'identique :
    // s'ils divergeaient du défaut sans qu'on l'ait voulu, le projecteur
    // tournerait à un rythme que personne n'a réglé.
    assert.deepEqual(r.temps, REGLAGE_DEFAUT.temps, "les durées du fichier ne sont plus celles du défaut");
    // Un seul écart voulu : la règle du jeu. Un sticker reste collé jusqu'à
    // ce qu'un joueur le décolle, et les suivants s'empilent par-dessus. Les
    // deux cases restent au Banc pour essayer autre chose ; le profil servi,
    // lui, suit la règle.
    assert.deepEqual(r.stickers, { ...REGLAGE_DEFAUT.stickers, dureeIllimitee: true, empileALaQuestion: true });
  });

  it("ne perd aucun macaron à l'assainissement", () => {
    // Si le fichier en déclare cinq et que le jeu n'en garde que quatre, c'est
    // qu'un est mal écrit — et il aurait disparu en silence.
    assert.equal(fusionner(brut).macarons.length, brut.macarons.length);
  });
});

describe("les catalogues tiennent debout", () => {
  const css = readFileSync(join(RACINE, "app", "globals.css"), "utf8");
  const animations = new Set([...css.matchAll(/^\.(duel-[a-z-]+)\s*[,{]/gm)].map((m) => m[1]));
  const couleurs = new Set([...css.matchAll(/^\s*(--[a-z0-9-]+):/gm)].map((m) => m[1]));

  // Tous les profils du dépôt, pas seulement l'actif : une proposition qu'on
  // se passe entre nous doit être saine AVANT qu'on la rende active, sinon
  // le défaut ne se découvre qu'une fois devant les joueurs.
  const DOSSIER = join(RACINE, "profils-reveal");
  const profils = readdirSync(DOSSIER)
    .filter((f) => f.endsWith(".json"))
    .map((f) => [f, fusionner(JSON.parse(readFileSync(join(DOSSIER, f), "utf8")))] as const);

  it("il y a au moins le profil actif", () => {
    assert.ok(profils.some(([f]) => f === "actif.json"), "actif.json manque : le jeu n'aurait plus de profil à servir");
  });

  for (const [fichier, profil] of profils) {
    it(`${fichier} : chaque macaron porte une animation qui existe`, () => {
      // Une classe absente ne lève rien : le macaron paraît sans arriver, et
      // personne ne sait dire pourquoi il a l'air posé là.
      for (const m of profil.macarons) {
        assert.ok(animations.has(m.apparition.animation), `${m.id} : « ${m.apparition.animation} » n'est pas dans globals.css`);
      }
    });

    it(`${fichier} : chaque macaron porte une couleur de la palette`, () => {
      for (const m of profil.macarons) {
        const nom = /^var\((--[a-z0-9-]+)\)$/.exec(m.tone)?.[1];
        assert.ok(nom && couleurs.has(nom), `${m.id} : « ${m.tone} » n'est pas une couleur de la palette`);
      }
    });

    it(`${fichier} : chaque macaron a une identité unique et tient dans le cadre`, () => {
      // L'identité sert de clé de rendu : deux macarons homonymes
      // s'effaceraient l'un l'autre à l'écran.
      const ids = profil.macarons.map((m) => m.id);
      assert.equal(new Set(ids).size, ids.length, "deux macarons portent le même identifiant");
      for (const m of profil.macarons) {
        assert.ok(m.position.x >= 0 && m.position.x <= 100, `${m.id} : x hors cadre`);
        assert.ok(m.position.y >= 0 && m.position.y <= 100, `${m.id} : y hors cadre`);
      }
    });
  }

  it("le profil actif est bien celui que le jeu a chargé", () => {
    const surDisque = profils.find(([f]) => f === "actif.json")?.[1];
    assert.deepEqual(REGLAGE_ACTIF, surDisque, "le module et le fichier ne disent pas la même chose");
  });
});
