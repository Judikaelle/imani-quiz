import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DUREE_DE_REVELATION_MS } from "./royale";
import type { SortDeJoueur } from "./resolution";
import {
  casesVoisines,
  dispositionDesCases,
  type EntreeDeTrappe,
  FIN_DU_REJEU_MS,
  motDeLaFin,
  placeDansLaCase,
  planDeTrappe,
  poseA,
  tuileDeColonne,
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
    mot: { quoi: "astuce", texte: "Saturne est saturée de lunes." },
    ...extra,
  };
}

describe("motDeLaFin — ce qu'un avatar dit à la fin", () => {
  it("l'astuce d'abord", () => {
    assert.deepEqual(motDeLaFin({ mnemonic: "  Satur-née de lunes. ", explanation: "Saturne compte 274 lunes." }), {
      quoi: "astuce",
      texte: "Satur-née de lunes.",
    });
  });

  it("sans astuce, l'information complémentaire, sans son adresse de source", () => {
    assert.deepEqual(
      motDeLaFin({ mnemonic: "  ", explanation: "Saturne compte 274 lunes.\n\nSource : https://fr.wikipedia.org/wiki/Saturne" }),
      { quoi: "info", texte: "Saturne compte 274 lunes." },
    );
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
    const f = planDeTrappe(entree([s])).figures[0];
    const cases = f.etapes.flatMap((e) => (e.cible.quoi === "case" ? [e.cible.case] : []));
    assert.equal(cases[0], 0, "le focus ne naît pas sur la première proposition");
    for (let i = 1; i < cases.length; i++) {
      if (cases[i] === cases[i - 1]) continue;
      assert.ok(casesVoisines(cases[i - 1], cases[i], PROPS.length), `saut de ${cases[i - 1]} à ${cases[i]}`);
    }
    assert.equal(cases.at(-1), 3);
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

describe("planDeTrappe — la scène tient dans le temps que le serveur réserve", () => {
  it("à cinquante, quatre propositions, toutes les cases pleines et un mot", () => {
    const sorts = Array.from({ length: 50 }, (_, i) =>
      sort(`j${i}`, PROPS[i % 4], 1 + (i % 3), {
        trajet: [
          { choix: PROPS[(i + 1) % 4], ms: 1_000, entree: i % 2 ? "manette" : "souris" },
          { choix: PROPS[i % 4], ms: 14_900, entree: i % 2 ? "manette" : "souris" },
        ],
      }),
    );
    const plan = planDeTrappe(entree(sorts));
    assert.ok(plan.temps.fin <= DUREE_DE_REVELATION_MS, `la scène dure ${plan.temps.fin} ms`);
    for (const f of plan.figures) {
      if (f.tRetour !== null) assert.ok(f.tRetour + 700 <= DUREE_DE_REVELATION_MS, `${f.username} rentre trop tard`);
    }
  });
});

describe("la géométrie de la scène", () => {
  const dedans = (p: { x: number; y: number }, r: { x: number; y: number; w: number; h: number }) =>
    p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

  it("dispose deux à cinq cases sans les faire se chevaucher", () => {
    for (const n of [2, 3, 4, 5]) {
      const cases = dispositionDesCases(n);
      assert.equal(cases.length, n);
      for (let i = 0; i < n; i++)
        for (let j = i + 1; j < n; j++) {
          const a = cases[i];
          const b = cases[j];
          const separees = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
          assert.ok(separees, `${n} cases : ${i} et ${j} se chevauchent`);
        }
    }
  });

  it("range une case pleine sans que deux figures se recouvrent", () => {
    const rect = dispositionDesCases(4)[0];
    for (const capacite of [1, 7, 23, 48]) {
      const places = Array.from({ length: capacite }, (_, k) => placeDansLaCase(k, capacite, rect));
      for (const p of places) assert.ok(dedans(p, rect), `capacité ${capacite} : une place sort de la case`);
      const d = places[0].diametre;
      for (let i = 0; i < places.length; i++)
        for (let j = i + 1; j < places.length; j++) {
          // En unités réelles : la scène fait 16 sur 11.
          const dist = Math.hypot((places[i].x - places[j].x) * 16, (places[i].y - places[j].y) * 11);
          assert.ok(dist >= d * 16 * 0.99, `capacité ${capacite} : ${i} et ${j} se recouvrent`);
        }
    }
  });

  it("met la moitié de la table à gauche, l'autre à droite, sans tuile hors de sa colonne", () => {
    for (const n of [2, 9, 25, 50]) {
      const tuiles = Array.from({ length: n }, (_, i) => tuileDeColonne(i, n));
      assert.equal(tuiles.filter((t) => t.cote === "gauche").length, Math.ceil(n / 2));
      for (const t of tuiles) {
        assert.ok(t.cote === "gauche" ? t.x + t.w <= 0.2 : t.x >= 0.8, `n=${n} : une tuile déborde`);
        assert.ok(t.y >= 0 && t.y + t.h <= 1, `n=${n} : une tuile sort de la scène`);
      }
    }
  });
});

describe("poseA — où est une figure à l'instant t", () => {
  const sorts = [sort("a1", "Jupiter", 2), sort("moi", "Saturne", 2)];
  const plan = planDeTrappe(entree(sorts));
  const fig = (u: string) => plan.figures.find((f) => f.username === u)!;

  it("invisible avant de sortir de sa colonne", () => {
    assert.equal(poseA(fig("moi"), 0, plan).a, 0);
  });

  it("posée à sa place quand elle valide", () => {
    const f = fig("moi");
    const pose = poseA(f, f.etapes.at(-1)!.t + 1, plan);
    const place = placeDansLaCase(f.place, plan.capacite, plan.geometrie.cases[f.caseFinale!]);
    assert.ok(Math.abs(pose.x - place.x) < 0.02 && Math.abs(pose.y - place.y) < 0.03);
    assert.equal(pose.a, 1);
  });

  it("disparue après sa chute", () => {
    const f = fig("a1");
    assert.equal(poseA(f, f.tChute! + 5_000, plan).a, 0);
  });

  it("rentrée dans sa colonne à la fin", () => {
    const f = fig("moi");
    assert.equal(poseA(f, plan.temps.fin, plan).a, 0);
  });
});
