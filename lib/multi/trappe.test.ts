import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { encoderFigure, figureDe } from "@/lib/figure/figure";
import { DUREE_DE_LA_FEINTE_MS, DUREE_DE_LA_RUEE_MS, DUREE_DE_REVELATION_MS, dureeDeRevelation, feinteDuTour, rueeAuTour } from "./royale";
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
  FIN_DU_REJEU_MS,
  type GeometrieDeTrappe,
  INFO_MS,
  MOT_SEUL_MS,
  motDeLaFin,
  planDeTrappe as planSur,
  placesDeFoule,
  poseA,
  type Rect,
  regardA,
  simulerFoule,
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

  it("le silence s'éteint à la fin du rejeu et tombe avant les trappes", () => {
    const f = fig("muet");
    assert.equal(f.caseFinale, null);
    assert.ok(f.tChute !== null && f.tChute >= FIN_DU_REJEU_MS && f.tChute < plan.temps.trappes);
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
    assert.equal(new Set(jouees).size, 10, "les dix feintes ne tournent pas toutes");
    // Jamais en même temps qu'une ruée.
    for (let tour = 0; tour < 40; tour++) assert.ok(!(feinteDuTour(tour) && rueeAuTour(tour)), `tour ${tour}`);
  });

  it("le faux vert vise une case qui s'ouvrira, et la mauvaise enveloppe n'annonce jamais la bonne réponse", () => {
    for (let tour = 0; tour < 40; tour += 4) {
      const plan = planDeTrappe(entree(salle(), { tour }));
      assert.ok(plan.feinte, `tour ${tour}`);
      const cible = plan.feinte!.cible!;
      assert.equal(plan.cases[cible].juste, false, `tour ${tour} : la feinte vise la bonne case`);
      assert.ok(plan.cases[cible].ouverture !== null);
      assert.notEqual(plan.feinte!.mauvaise, "Saturne");
      // Ses étiquettes se jouent entre l'annonce et les trappes — ou juste après.
      const tf = plan.temps.feinte!;
      for (const m of plan.moments.filter((x) => !x.cle.startsWith("bilan"))) {
        assert.ok(m.de >= tf.de && m.de < plan.temps.trappes, `tour ${tour} : ${m.cle} hors de la feinte`);
      }
    }
  });

  it("le faux vert allume la case visée puis la démasque, et sa foule saute de joie pour rien", () => {
    const tour = [...Array(40).keys()].find((t) => feinteDuTour(t) === "faux-vert")!;
    const plan = planDeTrappe(entree(salle(), { tour }));
    const F = plan.temps.feinte!.de;
    const cible = plan.feinte!.cible!;
    assert.equal(casesA(plan, F + 500)[cible].fauxVert, true);
    assert.equal(casesA(plan, F + 1_500)[cible].demasque, true);
    assert.equal(casesA(plan, F + 500).filter((c) => c.fauxVert).length, 1);
    const surCible = plan.figures.find((f) => f.caseFinale === cible)!;
    const altitudes = Array.from({ length: 30 }, (_, k) => poseA(surCible, F + 150 + k * 35, plan).y);
    const auRepos = poseA(surCible, F + 2_000, plan).y;
    assert.ok(Math.min(...altitudes) < auRepos - plan.diametre * 0.3, "personne ne saute");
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
    assert.equal(toiA(fig("b2"), plan.temps.annonce), false);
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
          assert.ok(Math.hypot(pos[a].x - pos[b].x, pos[a].y - pos[b].y) >= plan.diametre * 0.8, `case ${c} : deux figures l'une sur l'autre`);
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

  it("dit le mot de la fin à la place mesurée de l'orateur, à sa taille", () => {
    const f = plan.figures.find((x) => x.orateur)!;
    const pose = poseA(f, plan.temps.mot!.de + 100, plan);
    assert.ok(proche(pose, plan.geometrie.orateur), "l'orateur n'est pas à sa place");
    assert.equal(pose.s, 48 / D);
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
