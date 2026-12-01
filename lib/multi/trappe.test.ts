import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { encoderFigure, figureDe } from "@/lib/figure/figure";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { DUREE_DE_LA_FEINTE_MS, DUREE_DE_LA_RUEE_MS, DUREE_DE_REVELATION_MS, dureeDeRevelation, FEINTES, feinteDuTour, rueeAuTour } from "./royale";
import type { SortDeJoueur } from "./resolution";
import {
  ASTUCE_MS,
  capaciteDeTrappe,
  casesA,
  casesVoisines,
  dansLaFoule,
  enteteA,
  diametreDeFoule,
  type EntreeDeTrappe,
  CHUTE_MS,
  FIN_DU_REJEU_MS,
  type GeometrieDeTrappe,
  IMPACT_MS,
  INFO_MS,
  PERTE_DE_VIE_MS,
  perteDeVieA,
  contourA,
  MOT_SEUL_MS,
  motDeLaFin,
  motDeLaScene,
  INFO_MAX_CARACTERES,
  planDeTrappe as planSur,
  placesDeFoule,
  poseA,
  type Rect,
  regardA,
  RETOMBEE_MS,
  simulerFoule,
  SONNEE_MS,
  tempsDeLecture,
  sueurA,
  toiA,
  tuileA,
  viesA,
} from "./trappe";

const PROPS = ["Jupiter", "Saturne", "Uranus", "Neptune"];

/** Un sort de joueur, juste ou faux selon son choix, avec un trajet d'un seul pas. */
function sort(username: string, choix: string | null, vies = 2, extra: Partial<SortDeJoueur> = {}): SortDeJoueur {
  const juste = choix === "Saturne";
  const perd = !juste;
  return {
    username,
    avatar: null,
    aRepondu: choix !== null,
    choix,
    juste,
    viesAvant: vies,
    viesApres: perd ? vies - 1 : vies,
    elimineIci: perd && vies === 1,
    spectateur: false,
    abandonne: false,
    trajet: choix === null ? [] : [{ choix, ms: 3_000 + username.length * 100, entree: "souris" }],
    emote: null,
    ...extra,
  };
}

/** Le diamètre des figures sur les cases, dans la géométrie de ces tests. */
const D = 30;

/**
 * Une géométrie comme l'écran la mesurerait : les propositions en deux colonnes
 * — ou en une seule, comme sur un téléphone —, chaque plancher avec autant de
 * places que la case la plus pleine, huit par rangée, et les figures des
 * colonnes de part et d'autre.
 */
function geometrie(e: EntreeDeTrappe, colonnes = 2): GeometrieDeTrappe {
  const capacite = capaciteDeTrappe(e);
  const rangees = Math.ceil(capacite / 8);
  const cases = e.propositions.map((_, i) => {
    const plancher = {
      x: 300 + (i % colonnes) * 340,
      y: 200 + Math.floor(i / colonnes) * (rangees * (D + 4) + 80),
      w: 300,
      h: rangees * (D + 4) + 4,
    };
    const places = Array.from({ length: capacite }, (_, k) => ({
      x: plancher.x + 4 + D / 2 + (k % 8) * (D + 4),
      y: plancher.y + 4 + D / 2 + Math.floor(k / 8) * (D + 4),
    }));
    return { plancher, places };
  });
  const maisons = Object.fromEntries(
    e.sorts.map((s, i) => [s.username, { x: i % 2 ? 1_100 : 100, y: 150 + Math.floor(i / 2) * 50, taille: 40 }]),
  );
  return { cases, diametre: D, maisons, orateur: { x: 330, y: 700, taille: 48 } };
}

const planDeTrappe = (e: EntreeDeTrappe, colonnes = 2) => planSur(e, geometrie(e, colonnes));

function entree(sorts: SortDeJoueur[], extra: Partial<EntreeDeTrappe> = {}): EntreeDeTrappe {
  return {
    questionId: "q-1",
    tour: 4,
    propositions: PROPS,
    solution: "Saturne",
    chronoMs: 15_000,
    sorts,
    ordre: sorts.filter((s) => !s.abandonne && s.viesAvant > 0).map((s) => s.username),
    monUsername: "moi",
    mot: {
      info: "Saturne compte 274 lunes confirmées : presque deux fois plus que toutes les autres planètes réunies.",
      astuce: "SATURne est SATURée de lunes.",
    },
    ...extra,
  };
}

describe("motDeLaFin — ce qu'un avatar dit à la fin", () => {
  it("l'information complémentaire, puis l'astuce : les deux", () => {
    assert.deepEqual(
      motDeLaFin({
        mnemonic: "  SATURne est SATURée de lunes. ",
        explanation: "Saturne compte 274 lunes confirmées.\n\nSource : https://fr.wikipedia.org/wiki/Saturne_(plan%C3%A8te)",
      }),
      { info: "Saturne compte 274 lunes confirmées.", astuce: "SATURne est SATURée de lunes." },
    );
  });

  it("l'une sans l'autre quand la question n'a qu'elle", () => {
    assert.deepEqual(motDeLaFin({ mnemonic: "  ", explanation: "Saturne compte 274 lunes." }), {
      info: "Saturne compte 274 lunes.",
      astuce: null,
    });
    assert.deepEqual(motDeLaFin({ mnemonic: "SATURne est SATURée de lunes.", explanation: null }), {
      info: null,
      astuce: "SATURne est SATURée de lunes.",
    });
  });

  it("ni l'une ni l'autre : rien à dire", () => {
    assert.equal(motDeLaFin({ mnemonic: null, explanation: null }), null);
    assert.equal(motDeLaFin({ mnemonic: "", explanation: "Source : https://exemple.org" }), null);
  });
});

/**
 * Le mot de la fin se lit en deux lignes, et deux fois plus longtemps
 * (Pierre, 14 octobre 2026) : coupée à 220 caractères, l'information
 * remplissait cinq lignes de bulle, qu'on n'avait pas le temps de lire en
 * quatre secondes. Puis deux lignes au plus, et plus jamais de « … » à la fin
 * (Pierre, 27 octobre 2026) : des phrases entières, ou rien.
 */
describe("le mot de la fin se lit", () => {
  const longue = `${"Saturne compte des lunes par centaines, et on en découvre encore. ".repeat(6)}Source : https://fr.wikipedia.org/wiki/Saturne`;

  it("tient en deux lignes de bulle, en phrases entières", () => {
    const mot = motDeLaFin({ mnemonic: null, explanation: longue })!;
    assert.ok(mot.info!.length <= INFO_MAX_CARACTERES, `${mot.info!.length} caractères`);
    assert.ok(!mot.info!.endsWith("…"), mot.info!);
    assert.ok(mot.info!.endsWith("."), mot.info!);
  });

  it("se tait plutôt que de couper sa phrase", () => {
    const uneSeule = `Saturne compte ${"des lunes, ".repeat(30)}et on en découvre encore.`;
    assert.equal(motDeLaFin({ mnemonic: "SATURne est SATURée de lunes.", explanation: uneSeule })?.info, null);
    assert.equal(motDeLaFin({ mnemonic: null, explanation: uneSeule }), null);
  });

  it("dure deux fois plus longtemps qu'avant : 8 s l'information, 6,4 s l'astuce", () => {
    assert.equal(INFO_MS, 8_000);
    assert.equal(ASTUCE_MS, 6_400);
    assert.equal(MOT_SEUL_MS, 9_200);
  });
});

describe("planDeTrappe — l'ordre des trappes", () => {
  it("ouvre les cases vides ensemble, puis les autres de la moins à la plus pleine ; la bonne jamais", () => {
    const sorts = [
      sort("a1", "Jupiter"),
      sort("a2", "Jupiter"),
      sort("a3", "Jupiter"),
      sort("c1", "Uranus"),
      sort("b1", "Saturne"),
      sort("moi", "Saturne"),
    ];
    const plan = planDeTrappe(entree(sorts));
    const parLabel = new Map(plan.cases.map((c) => [c.label, c]));
    assert.equal(parLabel.get("Saturne")!.ouverture, null, "la bonne case s'est ouverte");
    const neptune = parLabel.get("Neptune")!.ouverture!;
    const uranus = parLabel.get("Uranus")!.ouverture!;
    const jupiter = parLabel.get("Jupiter")!.ouverture!;
    assert.ok(neptune < uranus, "la case vide n'est pas partie la première");
    assert.ok(uranus < jupiter, "la case la plus pleine n'est pas gardée pour la fin");
    assert.ok(plan.temps.verdict > jupiter, "le verdict tombe avant la dernière trappe");
  });

  it("le verdict suit l'annonce même quand personne ne s'est trompé", () => {
    const plan = planDeTrappe(entree([sort("b1", "Saturne"), sort("moi", "Saturne")]));
    assert.ok(plan.temps.verdict > plan.temps.trappes);
  });
});

describe("planDeTrappe — qui tombe, et quand", () => {
  const sorts = [
    sort("a1", "Jupiter", 1),
    sort("a2", "Jupiter", 3),
    sort("b1", "Saturne", 1),
    sort("moi", "Saturne", 2),
    sort("muet", null, 2),
  ];
  const plan = planDeTrappe(entree(sorts));
  const fig = (u: string) => plan.figures.find((f) => f.username === u)!;
  const ouvertureDe = (label: string) => plan.cases.find((c) => c.label === label)!.ouverture!;

  it("une réponse fausse tombe par sa trappe, après son ouverture", () => {
    for (const u of ["a1", "a2"]) {
      const f = fig(u);
      assert.ok(f.tChute !== null && f.tChute >= ouvertureDe("Jupiter"), `${u} ne tombe pas par sa trappe`);
    }
  });

  it("une réponse juste ne tombe pas, et repart vers sa colonne", () => {
    for (const u of ["b1", "moi"]) {
      assert.equal(fig(u).tChute, null, `${u} est tombée`);
      assert.ok(fig(u).tRetour !== null && fig(u).tRetour! > plan.temps.verdict);
    }
  });

  it("le silence reste dans sa case, et ne perd sa vie qu'au moment où la bonne réponse s'allume", () => {
    // Il flottait près de sa colonne pendant tout le rejeu, puis tombait avec
    // une trappe. Il reste maintenant dans sa case ; quand la bonne réponse
    // s'allume en vert, il est aspiré vers le haut, retombe du ciel et perd sa
    // vie au choc (Tony, 14 octobre 2026 — pas avant : « bien attendre le
    // reveal de la bonne réponse »).
    const f = fig("muet");
    const maison = plan.geometrie.maisons.muet;
    assert.equal(f.caseFinale, null);
    assert.equal(tuileA(f, 2_500), "pleine", "il quitte sa case pendant le rejeu");
    assert.equal(tuileA(f, plan.temps.verdict - 1), "pleine", "il quitte sa case avant que la bonne réponse s'allume");
    assert.equal(viesA(f, plan.temps.verdict), 2, "il perd sa vie avant la bonne réponse");
    assert.ok(f.tAtterrit !== null && f.tAtterrit > plan.temps.verdict && f.tAtterrit < plan.temps.verdict + 1_500, `puni à ${f.tAtterrit}, pas au vert (${plan.temps.verdict})`);
    assert.equal(viesA(f, f.tAtterrit! - 1), 2);
    assert.equal(viesA(f, f.tAtterrit!), 1);
    const aspire = poseA(f, f.tAtterrit! - RETOMBEE_MS - 80, plan);
    assert.ok(aspire.a === 1 && aspire.y < maison.y, "il n'est pas aspiré vers le haut avant de retomber");
    assert.equal(f.tRetour, null);
  });

  it("qui a répondu ne retombe pas sur sa case avant que la première trappe s'ouvre", () => {
    const premiere = Math.min(...plan.cases.filter((c) => c.ouverture !== null).map((c) => c.ouverture!));
    for (const f of plan.figures.filter((x) => x.caseFinale !== null)) {
      if (f.tAtterrit !== null) assert.ok(f.tAtterrit > premiere, `${f.username} atterrit à ${f.tAtterrit}, avant la première trappe (${premiere})`);
    }
  });

  it("les cœurs se vident à l'atterrissage, pas avant", () => {
    const f = fig("a2");
    assert.equal(viesA(f, f.tChute! - 1), 3);
    assert.equal(viesA(f, f.tChute! + 10_000), 2);
    assert.equal(viesA(fig("moi"), 100_000), 2);
  });

  it("une figure sur sa dernière vie a peur dès l'annonce ; les autres non", () => {
    assert.equal(fig("a1").stress, true);
    assert.equal(fig("b1").stress, true);
    assert.equal(fig("a2").stress, false);
    assert.equal(fig("moi").stress, false);
  });

  it("ne met en scène que celles qui entraient en jeu", () => {
    const avecSpectatrice = planDeTrappe(
      entree([...sorts, sort("spectatrice", null, 0, { spectateur: true, viesAvant: 0, viesApres: 0 })]),
    );
    assert.equal(avecSpectatrice.figures.some((f) => f.username === "spectatrice"), false);
  });
});

describe("planDeTrappe — le trajet rejoué", () => {
  it("chacune quitte sa colonne à son rythme : qui choisit tard sort tard", () => {
    const tot = sort("tot", "Saturne", 2, { trajet: [{ choix: "Saturne", ms: 1_000, entree: "souris" }] });
    const tard = sort("tard", "Saturne", 2, { trajet: [{ choix: "Saturne", ms: 12_000, entree: "souris" }] });
    const plan = planDeTrappe(entree([tot, tard]));
    const f = (u: string) => plan.figures.find((x) => x.username === u)!;
    assert.ok(f("tard").tSortie > f("tot").tSortie + 1_500, `départs trop proches : ${f("tot").tSortie} et ${f("tard").tSortie}`);
    // Elle arrive quand même à l'heure de son choix, rejoué.
    assert.ok(f("tard").etapes.at(-1)!.t - f("tard").tSortie < 2_000, "elle sort bien avant de choisir");
  });

  it("chaque pas devient une étape, dans la fenêtre du rejeu, et la dernière est la réponse", () => {
    const s = sort("hesitant", "Saturne", 2, {
      trajet: [
        { choix: "Jupiter", ms: 2_000, entree: "souris" },
        { choix: "Neptune", ms: 6_000, entree: "souris" },
        { choix: "Saturne", ms: 11_000, entree: "souris" },
      ],
    });
    const f = planDeTrappe(entree([s])).figures[0];
    const versCase = f.etapes.filter((e) => e.cible.quoi === "case");
    assert.deepEqual(
      versCase.map((e) => (e.cible.quoi === "case" ? PROPS[e.cible.case] : "")),
      ["Jupiter", "Neptune", "Saturne"],
    );
    for (const e of versCase) assert.ok(e.t > 0 && e.t <= FIN_DU_REJEU_MS, `étape hors du rejeu : ${e.t}`);
    assert.deepEqual(
      f.clics.map((c) => PROPS[c.case]),
      ["Jupiter", "Neptune", "Saturne"],
    );
  });

  it("à la manette, la figure saute de case voisine en case voisine, jamais en diagonale", () => {
    const s = sort("pad", "Neptune", 2, {
      // Jupiter (haut gauche) puis Neptune (bas droite) : une diagonale.
      trajet: [
        { choix: "Jupiter", ms: 2_000, entree: "manette" },
        { choix: "Neptune", ms: 9_000, entree: "manette" },
      ],
    });
    for (const colonnes of [2, 1]) {
      const plan = planDeTrappe(entree([s]), colonnes);
      const planchers = plan.geometrie.cases.map((c) => c.plancher);
      const cases = plan.figures[0].etapes.flatMap((e) => (e.cible.quoi === "case" ? [e.cible.case] : []));
      assert.equal(cases[0], 0, "le focus ne naît pas sur la première proposition");
      for (let i = 1; i < cases.length; i++) {
        if (cases[i] === cases[i - 1]) continue;
        assert.ok(casesVoisines(cases[i - 1], cases[i], planchers), `${colonnes} colonne(s) : saut de ${cases[i - 1]} à ${cases[i]}`);
      }
      assert.equal(cases.at(-1), 3);
    }
  });

  it("le même pour deux écrans qui n'ont pas montré les propositions dans le même ordre", () => {
    const sorts = [sort("a1", "Jupiter"), sort("b1", "Saturne"), sort("b2", "Saturne"), sort("moi", "Saturne")];
    const ici = planDeTrappe(entree(sorts));
    const ailleurs = planDeTrappe(entree(sorts, { propositions: [...PROPS].reverse() }));
    const resume = (p: typeof ici) =>
      p.figures.map((f) => ({ u: f.username, place: f.place, chute: f.tChute, orateur: f.orateur, delai: f.delai }));
    assert.deepEqual(resume(ici), resume(ailleurs));
  });
});

describe("planDeTrappe — le mot de la fin", () => {
  const sorts = [sort("a1", "Jupiter"), sort("b1", "Saturne"), sort("b2", "Saturne"), sort("moi", "Saturne")];

  it("une personne qui a eu juste le dit, et ce n'est pas moi quand d'autres l'ont eue", () => {
    // Vingt tours : un seul tirage pourrait tomber ailleurs que sur moi par
    // hasard, et le test passerait sans la règle.
    for (let tour = 0; tour < 20; tour++) {
      const plan = planDeTrappe(entree(sorts, { tour }));
      const orateurs = plan.figures.filter((f) => f.orateur);
      assert.equal(orateurs.length, 1);
      assert.equal(orateurs[0].juste, true, `tour ${tour} : l'orateur s'est trompé`);
      assert.notEqual(orateurs[0].username, "moi", `tour ${tour} : c'est moi qui parle`);
      assert.ok(plan.temps.mot && plan.temps.mot.de > plan.temps.verdict);
    }
  });

  it("dit l'information d'abord, puis l'astuce la rejoint", () => {
    const plan = planDeTrappe(entree(sorts));
    const mot = plan.temps.mot!;
    assert.equal(mot.astuce, mot.de + INFO_MS, "l'astuce ne vient pas après l'information");
    assert.ok(mot.a >= mot.astuce! + ASTUCE_MS, "l'astuce n'a pas le temps d'être lue");
    const astuceSeule = planDeTrappe(entree(sorts, { mot: { info: null, astuce: "SATURne est SATURée de lunes." } })).temps.mot!;
    assert.equal(astuceSeule.astuce, astuceSeule.de);
    const infoSeule = planDeTrappe(entree(sorts, { mot: { info: "Saturne compte 274 lunes.", astuce: null } })).temps.mot!;
    assert.equal(infoSeule.astuce, null);
    assert.equal(infoSeule.a - infoSeule.de, MOT_SEUL_MS);
  });

  it("sans mot, personne ne s'avance", () => {
    const plan = planDeTrappe(entree(sorts, { mot: null }));
    assert.equal(plan.figures.some((f) => f.orateur), false);
    assert.equal(plan.temps.mot, null);
  });

  it("sans personne qui ait eu juste, le mot se dit quand même, sans figure", () => {
    const plan = planDeTrappe(entree([sort("a1", "Jupiter"), sort("moi", "Uranus")]));
    assert.equal(plan.figures.some((f) => f.orateur), false);
    assert.ok(plan.temps.mot !== null);
  });
});

/** Une salle pleine : cinquante figures sur quatre propositions, toutes les cases pleines. */
const salle = () =>
  Array.from({ length: 50 }, (_, i) =>
    sort(i === 0 ? "moi" : `j${i}`, PROPS[i % 4], 1 + (i % 3), {
      trajet: [
        { choix: PROPS[(i + 1) % 4], ms: 1_000, entree: i % 2 ? "manette" : "souris" },
        { choix: PROPS[i % 4], ms: 14_900, entree: i % 2 ? "manette" : "souris" },
      ],
    }),
  );

describe("planDeTrappe — la scène tient dans le temps que le serveur réserve", () => {
  it("à cinquante, quatre propositions, toutes les cases pleines et les deux mots — avec ou sans feinte, avec ou sans ruée", () => {
    // Huit tours : la feinte (0, 4), la ruée (2, 6), et ni l'une ni l'autre.
    for (let tour = 0; tour < 8; tour++) {
      const plan = planDeTrappe(entree(salle(), { tour }));
      const budget = dureeDeRevelation(tour);
      assert.ok(plan.temps.fin <= budget, `tour ${tour} : la scène dure ${plan.temps.fin} ms pour ${budget}`);
      for (const f of plan.figures) {
        if (f.tRetour !== null) assert.ok(f.tRetour + 700 <= budget, `tour ${tour} : ${f.username} rentre trop tard`);
      }
    }
  });

  it("une feinte, une ruée : le temps qu'elles prennent est celui que le serveur réserve en plus", () => {
    const sans = planDeTrappe(entree(salle(), { tour: 1 }));
    const feinte = planDeTrappe(entree(salle(), { tour: 4 }));
    const ruee = planDeTrappe(entree(salle(), { tour: 6 }));
    assert.equal(feinte.temps.trappes - sans.temps.trappes, DUREE_DE_LA_FEINTE_MS);
    assert.equal(dureeDeRevelation(4) - dureeDeRevelation(1), DUREE_DE_LA_FEINTE_MS);
    // La ruée allonge l'attente de la dernière trappe, puis celle du bilan.
    assert.ok(ruee.temps.mot!.de - sans.temps.mot!.de <= DUREE_DE_LA_RUEE_MS);
    assert.equal(dureeDeRevelation(6) - dureeDeRevelation(1), DUREE_DE_LA_RUEE_MS);
    assert.equal(dureeDeRevelation(1), DUREE_DE_REVELATION_MS);
  });
});

describe("les feintes de l'annonce", () => {
  it("une question sur quatre, à partir de la première, et jamais la même deux fois de suite", () => {
    const feintes = Array.from({ length: 40 }, (_, tour) => feinteDuTour(tour));
    assert.ok(feintes[0] !== null);
    for (let tour = 0; tour < 40; tour++) assert.equal(feintes[tour] !== null, tour % 4 === 0, `tour ${tour}`);
    const jouees = feintes.filter((f) => f !== null);
    for (let i = 1; i < jouees.length; i++) assert.notEqual(jouees[i], jouees[i - 1]);
    assert.equal(new Set(jouees).size, FEINTES.length, "les feintes ne tournent pas toutes");
    // Jamais en même temps qu'une ruée.
    for (let tour = 0; tour < 40; tour++) assert.ok(!(feinteDuTour(tour) && rueeAuTour(tour)), `tour ${tour}`);
  });

  it("la feinte vise une case qui s'ouvrira, et ses étiquettes se jouent entre l'annonce et les trappes", () => {
    for (let tour = 0; tour < 40; tour += 4) {
      const plan = planDeTrappe(entree(salle(), { tour }));
      assert.ok(plan.feinte, `tour ${tour}`);
      const cible = plan.feinte!.cible!;
      assert.equal(plan.cases[cible].juste, false, `tour ${tour} : la feinte vise la bonne case`);
      assert.ok(plan.cases[cible].ouverture !== null);
      // Ses étiquettes se jouent entre l'annonce et les trappes — ou juste après.
      const tf = plan.temps.feinte!;
      for (const m of plan.moments.filter((x) => !x.cle.startsWith("bilan"))) {
        assert.ok(m.de >= tf.de && m.de < plan.temps.trappes, `tour ${tour} : ${m.cle} hors de la feinte`);
      }
    }
  });

  // Pierre, 27 octobre 2026 : le faux vert collait « Bravo ! » sur une mauvaise
  // réponse, la mauvaise enveloppe en annonçait une comme la bonne. Une feinte
  // fait durer l'annonce ; elle ne ment pas sur la réponse.
  it("aucune feinte ne donne une mauvaise réponse pour la bonne", () => {
    for (let tour = 0; tour < 4 * FEINTES.length * 2; tour += 4) {
      const plan = planDeTrappe(entree(salle(), { tour }));
      assert.ok(plan.feinte, `tour ${tour}`);
      for (const m of plan.moments) {
        assert.notEqual(m.genre, "enveloppe", `tour ${tour} : ${m.cle} annonce une réponse`);
        if (m.fond === "juste" && m.ou !== "centre") {
          assert.equal(plan.cases[m.ou.case].juste, true, `tour ${tour} : « ${m.texte} » félicite une mauvaise réponse`);
        }
      }
      const tf = plan.temps.feinte!;
      for (let t = tf.de; t < tf.a; t += 50) {
        casesA(plan, t).forEach((c, i) => assert.ok(!c.verte || plan.cases[i].juste, `tour ${tour} : une mauvaise case passe au vert`));
      }
    }
  });

  it("une question sans feinte n'en joue aucune", () => {
    const plan = planDeTrappe(entree(salle(), { tour: 1 }));
    assert.equal(plan.feinte, null);
    assert.equal(plan.temps.feinte, null);
    assert.ok(plan.moments.every((m) => m.cle.startsWith("bilan")));
  });
});

describe("la ruée — « Pas ta case ! »", () => {
  const tour = 2;
  const plan = planDeTrappe(entree(salle(), { tour }));
  const resquilleurs = plan.figures.filter((f) => f.resquille);
  const derniere = Math.max(...plan.cases.flatMap((c) => (c.ouverture === null ? [] : [c.ouverture])));
  const caseDerniere = plan.cases.findIndex((c) => c.ouverture === derniere);

  it("une part de la dernière case condamnée se faufile dans la bonne — jamais moi", () => {
    assert.ok(resquilleurs.length >= 1);
    assert.ok(resquilleurs.every((f) => f.caseFinale === caseDerniere && !f.moi));
    const surDerniere = plan.figures.filter((f) => f.caseFinale === caseDerniere && !f.moi).length;
    assert.ok(resquilleurs.length <= Math.max(1, Math.round(surDerniere * 0.3)));
  });

  it("les resquilleurs sont renvoyés au vert, et tombent après les autres", () => {
    const ruee = plan.temps.ruee!;
    for (const f of resquilleurs) {
      assert.ok(f.tChute! > plan.temps.verdict, `${f.username} tombe avant le vert`);
      // Pendant la ruée, la figure est dans la bonne case.
      const bonne = plan.cases.findIndex((c) => c.juste);
      const rect = plan.geometrie.cases[bonne].plancher;
      const p = poseA(f, ruee.a - 10, plan);
      assert.ok(p.x >= rect.x && p.x <= rect.x + rect.w && p.y >= rect.y && p.y <= rect.y + rect.h, `${f.username} n'est pas dans la bonne case`);
    }
    for (const f of plan.figures.filter((x) => x.caseFinale === caseDerniere && !x.resquille)) {
      assert.ok(f.tChute! >= derniere && f.tChute! < plan.temps.verdict);
    }
    const pasta = plan.moments.find((m) => m.cle === "pasta")!;
    assert.equal(pasta.texte, "Pas ta case !");
    assert.equal(pasta.de, ruee.ejection);
  });

  it("le même pour deux écrans qui n'ont pas montré les propositions dans le même ordre", () => {
    const ailleurs = planDeTrappe(entree(salle(), { tour, propositions: [...PROPS].reverse() }));
    assert.deepEqual(
      ailleurs.figures.filter((f) => f.resquille).map((f) => f.username),
      resquilleurs.map((f) => f.username),
    );
  });

  it("réserve son temps même quand personne ne peut resquiller", () => {
    const seule = planDeTrappe(entree([sort("b1", "Saturne"), sort("moi", "Jupiter")], { tour }));
    assert.equal(seule.figures.some((f) => f.resquille), false);
    assert.ok(seule.temps.ruee !== null);
  });
});

describe("le bilan, l'en-tête et le mot de la fin au milieu", () => {
  const sorts = [
    sort("a1", "Jupiter", 1),
    sort("a2", "Jupiter", 3),
    sort("b1", "Saturne", 1),
    sort("b2", "Saturne", 2),
    sort("moi", "Saturne", 2),
  ];
  const plan = planDeTrappe(entree(sorts, { tour: 1 }));

  it("dit qui est en lice, puis qui reste debout et qui sort", () => {
    assert.equal(enteteA(plan, plan.temps.verdict - 1), "5 en lice");
    assert.equal(enteteA(plan, plan.temps.verdict), "3 debout · 1 sort");
    const ruban = plan.moments.find((m) => m.cle === "bilan")!;
    assert.equal(ruban.texte, "3 debout · 2 à la trappe");
    assert.equal(ruban.de, plan.temps.bilan);
  });

  it("décolle le ruban pendant le mot de la fin, qui prend le milieu, puis le recolle", () => {
    const mot = plan.temps.mot!;
    const visibles = (t: number) => plan.moments.filter((m) => m.cle.startsWith("bilan") && t >= m.de && t < m.a);
    assert.equal(visibles(mot.de - 1).length, 1);
    assert.equal(visibles(mot.de + 1).length, 0);
    assert.equal(visibles(mot.a + 400).length, 1);
  });

  it("la salle regarde qui parle ; qui parle regarde la salle", () => {
    const mot = plan.temps.mot!;
    const orateur = plan.figures.find((f) => f.orateur)!;
    for (const f of plan.figures.filter((x) => !x.orateur && x.tChute === null)) {
      const ici = poseA(f, mot.de + 1_000, plan);
      const avant = poseA(f, mot.de + 960, plan);
      const r = regardA(f, mot.de + 1_000, plan, ici, avant);
      const vers = { x: plan.geometrie.orateur.x - ici.x, y: plan.geometrie.orateur.y - ici.y };
      const d = Math.hypot(vers.x, vers.y);
      assert.ok((r.x * vers.x + r.y * vers.y) / d > 0.95, `${f.username} ne regarde pas qui parle`);
    }
    const r = regardA(orateur, mot.de + 1_000, plan, poseA(orateur, mot.de + 1_000, plan), poseA(orateur, mot.de + 960, plan));
    assert.ok(r.y > 0, "qui parle ne regarde pas la salle");
  });

  it("transpire sur sa dernière vie, jusqu'au vert ou à la chute ; « toi » au-dessus de ma boule", () => {
    const fig = (u: string) => plan.figures.find((f) => f.username === u)!;
    assert.equal(sueurA(fig("b1"), plan.temps.annonce, plan), true);
    assert.equal(sueurA(fig("b1"), plan.temps.verdict + 10, plan), false, "sauvée par le vert, elle transpire encore");
    assert.equal(sueurA(fig("a1"), fig("a1").tChute! - 10, plan), true);
    assert.equal(sueurA(fig("a1"), fig("a1").tChute! + 10, plan), false);
    assert.equal(sueurA(fig("b2"), plan.temps.annonce, plan), false);
    assert.equal(toiA(fig("moi"), plan.temps.annonce), true);
  });

  it("préfère un orateur à lunettes, comme la maquette", () => {
    const habille = (u: string, accessoire: "lunettes" | "aucun") => encoderFigure({ ...figureDe(null, u), accessoire });
    for (let tour = 0; tour < 12; tour++) {
      const avec = planDeTrappe(
        entree(
          [
            ...sorts.filter((s) => s.username !== "b1" && s.username !== "b2"),
            sort("b1", "Saturne", 1, { avatar: habille("b1", "aucun") }),
            sort("b2", "Saturne", 2, { avatar: habille("b2", "lunettes") }),
          ],
          { tour },
        ),
      );
      assert.equal(avec.figures.find((f) => f.orateur)!.username, "b2", `tour ${tour}`);
    }
  });
});

/**
 * La retombée du ciel — la demande de Tony du 14 octobre 2026.
 *
 * Qui tombe par la trappe ne réapparaît plus d'un coup dans sa colonne : il
 * retombe du ciel sur SA case, une ombre l'annonce, et c'est le choc qui lui
 * prend le cœur — l'éclat au pointillé. Sur la dernière vie, l'impact le grise.
 */
describe("la retombée du ciel", () => {
  const sorts = [sort("a1", "Jupiter", 1), sort("a2", "Jupiter", 3), sort("moi", "Saturne", 2)];
  const plan = planDeTrappe(entree(sorts));
  const fig = (u: string) => plan.figures.find((f) => f.username === u)!;

  it("le cœur part à l'impact sur sa case, pas au fond de la trappe", () => {
    const f = fig("a2");
    assert.ok(f.tAtterrit !== null && f.tAtterrit > f.tChute! + CHUTE_MS, "pas d'atterrissage après la chute");
    assert.equal(viesA(f, f.tChute! + CHUTE_MS + 1), 3, "le cœur part encore au fond de la trappe");
    assert.equal(viesA(f, f.tAtterrit! - 1), 3);
    assert.equal(viesA(f, f.tAtterrit!), 2);
  });

  it("retombe du ciel au-dessus de sa case, puis s'y pose", () => {
    const f = fig("a2");
    const maison = plan.geometrie.maisons.a2;
    assert.equal(poseA(f, f.tChute! + CHUTE_MS + 1, plan).a, 0, "visible entre la trappe et le ciel");
    const milieu = poseA(f, f.tAtterrit! - RETOMBEE_MS / 2, plan);
    const presque = poseA(f, f.tAtterrit! - 20, plan);
    assert.equal(milieu.a, 1);
    assert.ok(Math.abs(milieu.x - maison.x) < 1, "elle ne tombe pas à l'aplomb de sa case");
    assert.ok(milieu.y < presque.y && presque.y <= maison.y, "elle ne descend pas vers sa case");
    assert.ok(milieu.ombre !== null && milieu.ombre! > 0 && milieu.ombre! < 1, "pas d'ombre qui l'annonce");
    assert.equal(tuileA(f, f.tAtterrit! - 1), "vide");
    assert.equal(tuileA(f, f.tAtterrit! + IMPACT_MS), "pleine");
  });

  it("l'éclat au pointillé dure le temps de l'impact, et seulement lui", () => {
    const f = fig("a2");
    assert.equal(poseA(f, f.tAtterrit! - 1, plan).impact ?? null, null);
    const p = poseA(f, f.tAtterrit! + IMPACT_MS / 2, plan).impact;
    assert.ok(p !== null && p !== undefined && p > 0 && p < 1, `éclat absent : ${p}`);
    assert.equal(poseA(f, f.tAtterrit! + IMPACT_MS + 1, plan).impact ?? null, null);
  });

  it("sur sa dernière vie : sonnée au choc, les yeux en croix, puis grisée", () => {
    const f = fig("a1");
    assert.equal(f.sort, true);
    assert.equal(viesA(f, f.tAtterrit!), 0, "le dernier cœur ne part pas au choc");
    const debut = poseA(f, f.tAtterrit! + 10, plan);
    assert.ok(debut.sonnee != null && debut.sonnee > 0 && debut.sonnee < 1, `pas sonnée au choc : ${debut.sonnee}`);
    assert.equal(debut.a, 1, "la figure sonnée doit rester visible");
    assert.equal(debut.eteinte, false, "grisée dès le choc, sans être sonnée d'abord");
    const tot = poseA(f, f.tAtterrit! + SONNEE_MS * 0.2, plan).gris ?? 0;
    const tard = poseA(f, f.tAtterrit! + SONNEE_MS * 0.95, plan).gris ?? 0;
    assert.ok(tot < 0.05 && tard > 0.5, `le gris ne vient pas à la fin : ${tot} puis ${tard}`);
    assert.equal(tuileA(f, f.tAtterrit! + SONNEE_MS - 1), "vide");
    assert.equal(tuileA(f, f.tAtterrit! + SONNEE_MS), "hors-jeu");
    assert.equal(poseA(f, f.tAtterrit! + SONNEE_MS + 1, plan).a, 0);
  });

  it("qui garde une vie n'est pas sonnée", () => {
    const f = fig("a2");
    assert.equal(poseA(f, f.tAtterrit! + 10, plan).sonnee ?? null, null);
  });

  it("montre la vie perdue en grand, le temps d'un cœur qui éclate, à partir du choc", () => {
    const f = fig("a2");
    assert.equal(perteDeVieA(f, f.tAtterrit! - 1), null);
    const milieu = perteDeVieA(f, f.tAtterrit! + PERTE_DE_VIE_MS / 2);
    assert.ok(milieu !== null && milieu > 0.4 && milieu < 0.6, `pas de cœur qui éclate : ${milieu}`);
    assert.equal(perteDeVieA(f, f.tAtterrit! + PERTE_DE_VIE_MS + 1), null);
    assert.equal(perteDeVieA(fig("moi"), 100_000), null);
  });

  it("les trappes se referment quand les figures regagnent leurs colonnes, pour la question suivante", () => {
    const ouverte = plan.cases.findIndex((c) => c.ouverture !== null);
    assert.ok(ouverte >= 0);
    assert.equal(casesA(plan, plan.temps.retour - 1)[ouverte].ouverte, true);
    const apres = casesA(plan, plan.temps.retour + 10)[ouverte];
    assert.equal(apres.ouverte, false, "la trappe reste ouverte à la fin");
    assert.equal(apres.refermee, true, "elle ne se referme pas, elle disparaît");
    assert.equal(casesA(plan, plan.temps.fin)[ouverte].ouverte, false);
  });

  it("le contour lumineux suit ma figure sur le terrain, et s'éteint quand elle tombe", () => {
    const tombe = planDeTrappe(entree([sort("moi", "Jupiter", 2), sort("bot:bip", "Saturne", 2)]));
    const moi = tombe.figures.find((f) => f.moi)!;
    const autre = tombe.figures.find((f) => !f.moi)!;
    const pendant = moi.etapes.at(-1)!.t + 200;
    assert.ok(contourA(moi, pendant) > 0.9, `pas de contour sur moi : ${contourA(moi, pendant)}`);
    assert.equal(contourA(autre, pendant), 0, "le contour entoure une autre figure");
    assert.equal(contourA(moi, moi.tChute! + 1), 0, "il entoure encore ma chute");
    assert.equal(contourA(moi, 0), 0, "il entoure ma figure encore dans sa colonne");
  });

  // Pierre, 27 octobre 2026 : au milieu de quarante bots, on ne retrouvait pas
  // ses amis — celles et ceux qui sont entrés par le code.
  it("un ami a son halo et son nom au-dessus de sa boule, comme ma figure a « toi » ; un bot, rien", () => {
    const plan = planDeTrappe(entree([sort("moi", "Jupiter", 2), sort("tony", "Saturne", 2), sort("bot:bip", "Saturne", 2)]));
    const de = (u: string) => plan.figures.find((f) => f.username === u)!;
    assert.equal(de("tony").ami, true);
    assert.equal(de("bot:bip").ami, false);
    assert.equal(de("moi").ami, false, "je ne suis pas mon propre ami");
    const pendant = de("tony").etapes.at(-1)!.t + 200;
    assert.ok(contourA(de("tony"), pendant) > 0.9, "pas de halo sur l'ami");
    assert.equal(contourA(de("bot:bip"), pendant), 0, "un halo sur le bot");
    assert.equal(toiA(de("tony"), plan.temps.annonce), true, "pas de nom au-dessus de l'ami");
    assert.equal(toiA(de("bot:bip"), plan.temps.annonce), false, "un nom au-dessus du bot");
  });

  it("une réponse juste ne retombe pas", () => {
    assert.equal(fig("moi").tAtterrit, null);
  });

  it("la scène dure jusqu'au dernier éclat", () => {
    const dernier = Math.max(...plan.figures.map((f) => (f.tAtterrit ?? 0) + Math.max(f.sort ? SONNEE_MS : IMPACT_MS, PERTE_DE_VIE_MS)));
    assert.ok(plan.temps.fin >= dernier, `la scène s'arrête à ${plan.temps.fin}, avant l'éclat de ${dernier}`);
  });
});

describe("les taquineries", () => {
  // Des petites phrases qui réagissent à la question jouée (Tony, 14 octobre
  // 2026) : « Plus qu'une vie ! », « Décide-toi ! », « Bon voyage ! ».
  const sorts = [
    sort("a1", "Jupiter", 1),
    sort("a2", "Jupiter", 3, { trajet: ["Uranus", "Saturne", "Neptune", "Jupiter"].map((choix, k) => ({ choix, ms: 2_000 + k * 1_500, entree: "souris" as const })) }),
    sort("b1", "Saturne", 2),
    sort("b2", "Saturne", 2),
    sort("moi", "Saturne", 1),
  ];
  const plan = planDeTrappe(entree(sorts));
  const avantLesTrappes = (b: { de: number }) => b.de >= FIN_DU_REJEU_MS && b.de < plan.temps.trappes;

  it("chambre qui joue sa dernière vie, avant que les trappes s'ouvrent — par la bouche d'une autre", () => {
    const visees = plan.bulles.filter((b) => avantLesTrappes(b) && /vie/i.test(b.texte));
    assert.ok(visees.length >= 1, `personne ne parle de dernière vie : ${JSON.stringify(plan.bulles.map((b) => b.texte))}`);
    assert.ok(visees.some((b) => b.username !== "a1" && b.username !== "moi"), "seules les figures en danger en parlent");
  });

  it("presse qui a changé d'avis encore et encore", () => {
    assert.ok(plan.bulles.some((b) => /Décide-toi|laquelle/i.test(b.texte)), `pas de « Décide-toi » : ${JSON.stringify(plan.bulles.map((b) => b.texte))}`);
  });

  it("salue qui tombe, depuis la bonne case", () => {
    const salut = plan.bulles.find((b) => /Bon voyage|À plus|Adieu|Tchao|débarras|Bye bye|tout le monde à la trappe|Ciao/i.test(b.texte));
    assert.ok(salut, "personne ne salue les chutes");
    assert.equal(plan.figures.find((f) => f.username === salut!.username)!.juste, true);
  });

  it("chambre la trappe qui emporte plusieurs figures, depuis la bonne case", () => {
    // « Tchao les losers ! » (Tony, 14 octobre 2026).
    const p = planDeTrappe(entree([sort("x1", "Jupiter", 2), sort("x2", "Jupiter", 2), sort("x3", "Jupiter", 2), sort("j1", "Saturne", 2), sort("j2", "Saturne", 2)]));
    const chambre = p.bulles.find((b) => /Tchao|débarras|Bye bye|tout le monde à la trappe/i.test(b.texte));
    assert.ok(chambre, `personne ne chambre la chute : ${JSON.stringify(p.bulles.map((b) => b.texte))}`);
    assert.equal(p.figures.find((f) => f.username === chambre!.username)!.juste, true);
    const ouverture = p.cases.find((c) => c.label === "Jupiter")!.ouverture!;
    assert.ok(chambre!.de >= ouverture, "chambrée avant que la trappe s'ouvre");
  });

  it("deux saluts ne se disent pas en même temps", () => {
    const deux = planDeTrappe(entree([sort("x1", "Jupiter", 2), sort("x2", "Jupiter", 2), sort("x3", "Uranus", 2), sort("j1", "Saturne", 2), sort("j2", "Saturne", 2), sort("j3", "Saturne", 2)]));
    const saluts = deux.bulles.filter((b) => /Bon voyage|À plus|Adieu/.test(b.texte)).sort((a, b) => a.de - b.de);
    for (let i = 1; i < saluts.length; i++) assert.ok(saluts[i].de >= saluts[i - 1].a, "deux saluts se recouvrent");
  });

  it("une figure ne dit jamais deux choses à la fois", () => {
    const parQui = new Map<string, { de: number; a: number }[]>();
    for (const b of plan.bulles) parQui.set(b.username, [...(parQui.get(b.username) ?? []), b]);
    for (const [qui, l] of parQui) {
      const tri = [...l].sort((x, y) => x.de - y.de);
      for (let i = 1; i < tri.length; i++) assert.ok(tri[i].de >= tri[i - 1].a, `${qui} parle deux fois en même temps`);
    }
  });
});

describe("la trappe en anglais", () => {
  // Les taquineries fusionnées étaient devenues des objets `{0:…,1:…}` :
  // `remplir(choisir(TAQUINERIES.chute))` levait sur `.replace`, et la
  // Royale plantait à presque chaque tour.
  it("se planifie sans lever, et ses bulles disent quelque chose", () => {
    const sorts = [
      sort("a1", "Jupiter", 1),
      sort("a2", "Jupiter", 3, { trajet: ["Uranus", "Saturne", "Neptune", "Jupiter"].map((choix, k) => ({ choix, ms: 2_000 + k * 1_500, entree: "souris" as const })) }),
      sort("x1", "Uranus", 2),
      sort("b1", "Saturne", 2),
      sort("b2", "Saturne", 2),
      sort("moi", "Saturne", 1),
    ];
    const e = entree(sorts);
    const plan = planSur(e, geometrie(e), dictionnaire("en").multi.trappe);
    assert.ok(plan.bulles.length > 0, "aucune bulle");
    for (const b of plan.bulles) assert.ok(typeof b.texte === "string" && b.texte.trim() !== "", `bulle vide : ${JSON.stringify(b)}`);
  });
});

describe("une question signalée garde son « Le savais-tu ? » pour elle", () => {
  it("l'astuce se dit encore ; l'information, non", () => {
    assert.deepEqual(
      motDeLaFin({ mnemonic: "SATURne est SATURée de lunes.", explanation: "Saturne compte 274 lunes.", factCheck: "flagged" }),
      { info: null, astuce: "SATURne est SATURée de lunes." },
    );
    assert.equal(motDeLaFin({ mnemonic: null, explanation: "Saturne compte 274 lunes.", factCheck: "flagged" }), null);
    assert.equal(motDeLaFin({ mnemonic: null, explanation: "Saturne compte 274 lunes.", factCheck: "verified" })?.info, "Saturne compte 274 lunes.");
  });
});

describe("le « Le savais-tu ? » qui ne tient pas reste à l'oreille", () => {
  // L'audit du 20 novembre 2026 : quand l'information ne tenait pas en deux
  // lignes — un téléphone, ou une page zoomée à 200 % —, elle était retirée du
  // mot de la fin, et la copie pour les lecteurs d'écran, qui lisait ce même
  // mot, disparaissait avec elle. La bulle se tait encore (Pierre, 27 octobre
  // 2026) ; ce qu'on entend ne dépend plus de la largeur de l'écran.
  const mot = { info: "Saturne compte 274 lunes.", astuce: "SATURne est SATURée de lunes." };

  it("la bulle se tait, le lecteur d'écran lit toujours l'information", () => {
    const { bulle, aLOreille } = motDeLaScene(mot, true);
    assert.deepEqual(bulle, { info: null, astuce: mot.astuce });
    assert.deepEqual(aLOreille, mot);
  });

  it("sans astuce, la bulle disparaît, pas l'information", () => {
    const seul = { info: mot.info, astuce: null };
    const { bulle, aLOreille } = motDeLaScene(seul, true);
    assert.equal(bulle, null);
    assert.deepEqual(aLOreille, seul);
  });

  it("quand tout tient, la bulle et l'oreille disent la même chose", () => {
    assert.deepEqual(motDeLaScene(mot, false), { bulle: mot, aLOreille: mot });
    assert.deepEqual(motDeLaScene(null, true), { bulle: null, aLOreille: null });
  });
});

describe("la bousculade", () => {
  const plan = planDeTrappe(entree(salle(), { tour: 1 }));
  const foule = simulerFoule(plan);

  it("est la même d'un calcul à l'autre : tous les écrans voient la même cohue", () => {
    assert.deepEqual(simulerFoule(plan).positions, foule.positions);
  });

  it("garde chacun dans son plancher, et personne sur personne une fois la foule posée", () => {
    const t = plan.temps.annonce - 50;
    plan.cases.forEach((_, c) => {
      const rect = plan.geometrie.cases[c].plancher;
      const ici = plan.figures.filter((f) => f.caseFinale === c && f.tChute === null || (f.caseFinale === c && f.tChute! > t));
      const pos = ici.map((f) => dansLaFoule(foule, f.username, t)!);
      for (const p of pos) {
        assert.ok(p.x >= rect.x - 0.5 && p.x <= rect.x + rect.w + 0.5 && p.y >= rect.y - 0.5 && p.y <= rect.y + rect.h + 0.5, `case ${c} : une figure hors du plancher`);
      }
      for (let a = 0; a < pos.length; a++)
        for (let b = a + 1; b < pos.length; b++) {
          assert.ok(Math.hypot(pos[a].x - pos[b].x, pos[a].y - pos[b].y) >= plan.diametre * 0.8, `case ${c} : deux figures l'une sur l'autre (${(Math.hypot(pos[a].x - pos[b].x, pos[a].y - pos[b].y) / plan.diametre).toFixed(3)} D, ${ici[a].username} et ${ici[b].username})`);
        }
    });
  });

  it("bouge pour de vrai : les figures ne sont pas figées à leur place", () => {
    const f = plan.figures.find((x) => x.caseFinale !== null && x.tChute === null)!;
    const t0 = plan.temps.annonce;
    const p = Array.from({ length: 20 }, (_, k) => dansLaFoule(foule, f.username, t0 + k * 100)!);
    assert.ok(new Set(p.map((q) => `${q.x.toFixed(2)},${q.y.toFixed(2)}`)).size > 1);
  });
});

describe("la géométrie mesurée", () => {
  const grille = (colonnes: number, n: number): Rect[] =>
    Array.from({ length: n }, (_, i) => ({ x: (i % colonnes) * 320, y: Math.floor(i / colonnes) * 100, w: 300, h: 80 }));

  it("lit les voisines sur la grille de deux colonnes : jamais en diagonale", () => {
    const quatre = grille(2, 4);
    assert.equal(casesVoisines(0, 1, quatre), true);
    assert.equal(casesVoisines(0, 2, quatre), true);
    assert.equal(casesVoisines(1, 3, quatre), true);
    assert.equal(casesVoisines(0, 3, quatre), false);
    assert.equal(casesVoisines(1, 2, quatre), false);
    // La dernière d'un nombre impair se range sous la première, pas au milieu.
    const trois = grille(2, 3);
    assert.equal(casesVoisines(2, 0, trois), true);
    assert.equal(casesVoisines(2, 1, trois), false);
  });

  it("lit les voisines sur une seule colonne : sans sauter de case", () => {
    const telephone = grille(1, 4);
    assert.equal(casesVoisines(0, 1, telephone), true);
    assert.equal(casesVoisines(2, 1, telephone), true);
    assert.equal(casesVoisines(0, 2, telephone), false);
    assert.equal(casesVoisines(0, 0, telephone), false);
  });

  it("range une case pleine dans son plancher sans que deux figures se recouvrent", () => {
    const planchers = [
      { x: 0, y: 0, w: 260, h: 110 },
      { x: 300, y: 0, w: 260, h: 140 },
    ];
    for (const capacite of [1, 3, 7, 23, 48]) {
      const d = diametreDeFoule(planchers, capacite, 52);
      assert.ok(d <= 52, `capacité ${capacite} : le plafond n'est pas tenu`);
      for (const plancher of planchers) {
        const places = placesDeFoule(plancher, capacite, d);
        assert.equal(places.length, capacite);
        for (const p of places) {
          const dedans =
            p.x - d / 2 >= plancher.x - 0.01 &&
            p.x + d / 2 <= plancher.x + plancher.w + 0.01 &&
            p.y - d / 2 >= plancher.y - 0.01 &&
            p.y + d / 2 <= plancher.y + plancher.h + 0.01;
          assert.ok(dedans, `capacité ${capacite} : une figure déborde de son plancher`);
        }
        for (let i = 0; i < places.length; i++)
          for (let j = i + 1; j < places.length; j++)
            assert.ok(Math.hypot(places[i].x - places[j].x, places[i].y - places[j].y) >= d - 0.01, `capacité ${capacite} : ${i} et ${j} se recouvrent`);
      }
    }
  });

  it("éparpille une petite foule dans toute sa case, au lieu de la blottir au milieu", () => {
    // Quatre figures serrées en losange au centre d'une grande case avaient
    // l'air rangées (Tony, 14 octobre 2026).
    const plancher = { x: 0, y: 0, w: 300, h: 150 };
    const places = placesDeFoule(plancher, 4, 30);
    const xs = places.map((p) => p.x);
    assert.ok(Math.max(...xs) - Math.min(...xs) >= plancher.w * 0.5, `blotties : de ${Math.min(...xs).toFixed(0)} à ${Math.max(...xs).toFixed(0)}`);
  });

  it("fait une foule, pas des rangées : aucune bande vide entre deux groupes", () => {
    // Le quinconce gardait des rangées bien visibles (Tony, 14 octobre 2026) :
    // triées de haut en bas, deux figures voisines ne laissent jamais entre
    // elles une bande vide de la hauteur d'une figure — la signature des
    // rangées, et d'une foule repoussée vers les bords.
    const plancher = { x: 0, y: 0, w: 300, h: 150 };
    const places = placesDeFoule(plancher, 12, 30);
    const ys = places.map((p) => p.y).sort((a, b) => a - b);
    const ecart = Math.max(...ys.slice(1).map((y, i) => y - ys[i]));
    assert.ok(ecart < 30, `des rangées : un vide de ${ecart.toFixed(1)} px entre deux groupes`);
  });

  it("ne range pas la foule en rangs d'oignon : chacune à sa hauteur, quand il y a la place", () => {
    // Une grille stricte alignait les figures en rangées, comme à l'école
    // (Tony, 14 octobre 2026).
    const plancher = { x: 0, y: 0, w: 300, h: 120 };
    const places = placesDeFoule(plancher, 5, 40);
    const hauteurs = new Set(places.map((p) => p.y.toFixed(1)));
    assert.ok(hauteurs.size >= 4, `trop alignées : ${places.map((p) => p.y.toFixed(1)).join(", ")}`);
  });

  it("donne aux figures la taille de la trappe d'avant quand elles sont peu, sans dépasser le plafond", () => {
    // Trois figures dans une case de 300 sur 120 : elles se voient de loin.
    assert.equal(diametreDeFoule([{ x: 0, y: 0, w: 300, h: 120 }], 3, 50), 50);
    // Quarante : elles rapetissent pour tenir.
    assert.ok(diametreDeFoule([{ x: 0, y: 0, w: 300, h: 120 }], 40, 50) < 30);
  });

  it("ne réserve que ce que la case la plus pleine demande, parmi celles en jeu", () => {
    const sorts = [
      sort("a1", "Jupiter"),
      sort("a2", "Jupiter"),
      sort("a3", "Jupiter"),
      sort("b1", "Saturne"),
      sort("parti", "Saturne", 2, { abandonne: true }),
    ];
    assert.equal(capaciteDeTrappe(entree(sorts)), 3);
    assert.equal(capaciteDeTrappe(entree([sort("muet", null)])), 1);
  });
});

describe("poseA — où est une figure à l'instant t", () => {
  const sorts = [sort("a1", "Jupiter", 2), sort("moi", "Saturne", 2), sort("b1", "Saturne", 2)];
  const plan = planDeTrappe(entree(sorts));
  const fig = (u: string) => plan.figures.find((f) => f.username === u)!;
  const proche = (a: { x: number; y: number }, b: { x: number; y: number }, ecart = 2) =>
    Math.abs(a.x - b.x) <= ecart && Math.abs(a.y - b.y) <= ecart;

  it("part de sa figure dans la colonne, à sa taille, invisible tant qu'elle n'en sort pas", () => {
    const f = fig("moi");
    const pose = poseA(f, 0, plan);
    assert.equal(pose.a, 0);
    assert.ok(proche(pose, plan.geometrie.maisons.moi), "elle ne part pas de sa colonne");
    assert.equal(pose.s, 40 / D);
  });

  it("se pose sur la place mesurée de sa case quand elle valide", () => {
    for (const u of ["moi", "b1"]) {
      const f = fig(u);
      const pose = poseA(f, f.etapes.at(-1)!.t + 1, plan);
      const place = plan.geometrie.cases[f.caseFinale!].places[f.place];
      assert.ok(proche(pose, place), `${u} n'est pas à sa place : ${pose.x}, ${pose.y}`);
      assert.equal(pose.a, 1);
    }
    assert.notEqual(fig("moi").place, fig("b1").place, "deux figures d'une même case prennent la même place");
  });

  it("disparue après sa chute", () => {
    const f = fig("a1");
    assert.equal(poseA(f, f.tChute! + 5_000, plan).a, 0);
  });

  it("l'orateur se tient immobile pendant qu'il parle : il ne sautille pas", () => {
    const f = plan.figures.find((x) => x.orateur)!;
    const { de, a } = plan.temps.mot!;
    for (let t = de; t < a; t += 37) {
      const pose = poseA(f, t, plan);
      assert.ok(Math.abs(pose.y - plan.geometrie.orateur.y) < 0.01, `l'orateur bouge à ${t} ms : ${pose.y}`);
    }
  });

  it("dit le mot de la fin à la place mesurée de l'orateur, à sa taille", () => {
    const f = plan.figures.find((x) => x.orateur)!;
    const pose = poseA(f, plan.temps.mot!.de + 100, plan);
    assert.ok(proche(pose, plan.geometrie.orateur), "l'orateur n'est pas à sa place");
    assert.equal(pose.s, 48 / D);
  });

  it("une fois posée, elle déambule dans sa case et penche à sa façon", () => {
    const tot = sort("tot", "Saturne", 2, { trajet: [{ choix: "Saturne", ms: 1_000, entree: "souris" }] });
    const autre = sort("autre", "Saturne", 2, { trajet: [{ choix: "Saturne", ms: 1_200, entree: "souris" }] });
    const p = planDeTrappe(entree([tot, autre, sort("x", "Jupiter", 2)]));
    const f = p.figures.find((x) => x.username === "tot")!;
    const g = p.figures.find((x) => x.username === "autre")!;
    const a1 = poseA(f, 2_000, p);
    const a2 = poseA(f, 3_200, p);
    assert.ok(Math.hypot(a1.x - a2.x, a1.y - a2.y) > 2, "figée à sa place");
    assert.ok(Math.abs(a1.rot) > 0.5 && Math.abs(a1.rot - poseA(g, 2_000, p).rot) > 0.5, `pas d'inclinaison propre : ${a1.rot}`);
  });

  it("rentrée dans sa colonne à la fin, et la tuile rallumée", () => {
    const f = fig("moi");
    const pose = poseA(f, plan.temps.fin, plan);
    assert.equal(pose.a, 0);
    assert.ok(proche(pose, plan.geometrie.maisons.moi));
    assert.equal(tuileA(f, plan.temps.fin), "pleine");
    assert.equal(tuileA(f, f.tSortie + 1), "vide");
  });
});

/**
 * LE DESSIN DANS LA BULLE (Tony, 21 octobre 2026). `demo-30` montre
 * l'échiquier, le plus long des dessins à se révéler ; l'information la plus
 * longue se lit en 7 s. C'est le pire cas : s'il tient, tout tient.
 */
describe("planDeTrappe — le mot de la fin dessiné", () => {
  const sorts = [sort("a1", "Jupiter"), sort("b1", "Saturne"), sort("b2", "Saturne"), sort("moi", "Saturne")];
  const LONGUE = "Le chaturanga, l'ancêtre des échecs, apparaît en Inde vers le sixième siècle, et la légende dit qu'un roi y perdit son royaume en grains de riz.";
  const dessine = (mot: EntreeDeTrappe["mot"], extra: Partial<EntreeDeTrappe> = {}) =>
    planDeTrappe(entree(sorts, { questionId: "demo-30", mot, ...extra })).temps.mot!;

  it("une question sans dessin n'en a pas", () => {
    assert.equal(planDeTrappe(entree(sorts)).temps.mot!.dessin, null);
  });

  it("une question écrite pour son dessin le retrouve par son énoncé, sans identifiant connu", () => {
    const mot = planDeTrappe(entree(sorts, { questionId: "hyphe-inconnu", enonce: "Combien de pattes a une araignée ?" })).temps.mot!;
    assert.equal(mot.dessin?.nom, "araignee");
  });

  it("l'information se lit seule, puis la bulle s'agrandit, puis le dessin se révèle", () => {
    const mot = dessine({ info: LONGUE, astuce: "Un grain, puis deux, puis quatre." });
    assert.ok(mot.dessin, "pas de dessin");
    assert.equal(tempsDeLecture(LONGUE), 7_000);
    assert.equal(mot.dessin.de, mot.de + tempsDeLecture(LONGUE), "le dessin vient pendant la lecture");
    assert.ok(mot.dessin.trace > mot.dessin.de, "le dessin n'attend pas que la bulle s'ouvre");
    assert.ok(mot.dessin.fin > mot.dessin.trace);
  });

  it("l'astuce vient sous le dessin, une fois qu'il se révèle, et a le temps d'être lue", () => {
    const mot = dessine({ info: LONGUE, astuce: "Un grain, puis deux, puis quatre." });
    assert.ok(mot.astuce !== null && mot.dessin);
    const presquePose = mot.dessin.trace + (mot.dessin.fin - mot.dessin.trace) * 0.8;
    assert.ok(mot.astuce >= presquePose && mot.astuce <= mot.dessin.fin, `l'astuce arrive à ${mot.astuce - mot.de} ms`);
    assert.ok(mot.a - mot.astuce >= 3_000, `l'astuce n'a que ${mot.a - mot.astuce} ms`);
  });

  it("le mot dure ce que dure le plus long mot sans dessin, même quand il n'a qu'un message", () => {
    for (const mot of [
      { info: LONGUE, astuce: "Un grain, puis deux." },
      { info: null, astuce: "Un grain, puis deux." },
      { info: LONGUE, astuce: null },
    ]) {
      const t = dessine(mot);
      assert.equal(t.a - t.de, INFO_MS + ASTUCE_MS);
    }
  });

  it("une astuce seule est le premier message : c'est elle qui se lit avant le dessin", () => {
    const mot = dessine({ info: null, astuce: "Un grain sur la première case, deux sur la deuxième." });
    assert.equal(mot.astuce, mot.de);
    assert.equal(mot.dessin!.de, mot.de + tempsDeLecture("Un grain sur la première case, deux sur la deuxième."));
  });

  it("la scène dessinée tient dans le temps que le serveur réserve", () => {
    for (let tour = 0; tour < 8; tour++) {
      const plan = planDeTrappe(entree(salle(), { tour, questionId: "demo-30", mot: { info: LONGUE, astuce: "Un grain, puis deux." } }));
      assert.ok(plan.temps.mot?.dessin, `tour ${tour} : pas de dessin`);
      const budget = dureeDeRevelation(tour);
      assert.ok(plan.temps.fin <= budget, `tour ${tour} : la scène dure ${plan.temps.fin} ms pour ${budget}`);
      for (const f of plan.figures) {
        if (f.tRetour !== null) assert.ok(f.tRetour + 700 <= budget, `tour ${tour} : ${f.username} rentre trop tard`);
      }
    }
  });
});
