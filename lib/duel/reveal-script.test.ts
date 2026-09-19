import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { activeGroup, debutDe, revealScript, shownAt, stepAt, stepBoundaries, type RevealFacts } from "./reveal-script";
import { REGLAGE_DEFAUT } from "@/lib/reveal/reglage";

// Every case below is checked by hand against revealScript()'s branch
// order in this file's comments — not just re-asserting whatever the
// function currently returns. Getting this wrong here would mean the
// reveal tells the wrong story for a whole class of questions.
describe("revealScript — choix du scénario", () => {
  it("désert : personne n'a trouvé, mise modérée des deux côtés", () => {
    const s = revealScript({ stakeA: "low", stakeB: "unsure", correctA: false, correctB: false, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });
    assert.equal(s.id, "desert");
  });

  it("double-faute : personne n'a trouvé, mais les deux s'avançaient fort", () => {
    const s = revealScript({ stakeA: "high", stakeB: "certain", correctA: false, correctB: false, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });
    assert.equal(s.id, "double-faute");
  });

  it("pari-perdu : un joueur s'avance fort et se trompe, l'autre a bon", () => {
    const s = revealScript({ stakeA: "certain", stakeB: "low", correctA: false, correctB: true, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });
    assert.equal(s.id, "pari-perdu");
  });

  it("extremes : écart de confiance d'au moins 3 crans entre les deux joueurs", () => {
    const s = revealScript({ stakeA: "certain", stakeB: "low", correctA: true, correctB: false, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });
    assert.equal(s.id, "extremes");
  });

  it("aucun-ne-cede : les deux se sont avancés (≥ high) et les deux ont bon", () => {
    const s = revealScript({ stakeA: "certain", stakeB: "high", correctA: true, correctB: true, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });
    assert.equal(s.id, "aucun-ne-cede");
  });

  it("la-chatte : les deux ont deviné au hasard (≤ unsure) et les deux ont bon", () => {
    const s = revealScript({ stakeA: "low", stakeB: "unsure", correctA: true, correctB: true, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });
    assert.equal(s.id, "la-chatte");
  });

  it("photo-finish : les deux ont bon, à moins d'une seconde d'écart", () => {
    const s = revealScript({ stakeA: "medium", stakeB: "high", correctA: true, correctB: true, msA: 4000, msB: 4300, memeChoix: null, leadChanged: false, last: false });
    assert.equal(s.id, "photo-finish");
  });

  it("meme-mise : même niveau de confiance déclaré, rien de plus spécifique en jeu", () => {
    const s = revealScript({ stakeA: "unsure", stakeB: "unsure", correctA: false, correctB: true, msA: 4000, msB: 4500, memeChoix: null, leadChanged: false, last: false });
    assert.equal(s.id, "meme-mise");
  });

  it("depassement : la tête du duel change de main sur cette question", () => {
    const s = revealScript({ stakeA: "medium", stakeB: "unsure", correctA: true, correctB: false, msA: 4000, msB: 6000, memeChoix: null, leadChanged: true, last: false });
    assert.equal(s.id, "depassement");
  });

  it("verdict : dernière question du duel", () => {
    const s = revealScript({ stakeA: "medium", stakeB: "unsure", correctA: true, correctB: false, msA: 4000, msB: 6000, memeChoix: null, leadChanged: false, last: true });
    assert.equal(s.id, "verdict");
  });

  it("standard : rien de remarquable, déroulé par défaut", () => {
    const s = revealScript({ stakeA: "medium", stakeB: "high", correctA: false, correctB: true, msA: 4000, msB: 6000, memeChoix: null, leadChanged: false, last: false });
    assert.equal(s.id, "standard");
  });

  // Plusieurs scénarios peuvent légitimement se superposer (ex. deux mises
  // identiques ET toutes deux ≥ high ET toutes deux justes) — celui vérifié
  // en premier dans revealScript() doit gagner, sans quoi le récit le plus
  // spécifique se ferait systématiquement écraser par le générique.
  describe("priorité entre scénarios qui se superposent", () => {
    it("aucun-ne-cede l'emporte sur une simple mise identique", () => {
      const s = revealScript({ stakeA: "certain", stakeB: "certain", correctA: true, correctB: true, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });
      assert.equal(s.id, "aucun-ne-cede");
    });

    it("la-chatte l'emporte sur une simple mise identique", () => {
      const s = revealScript({ stakeA: "low", stakeB: "low", correctA: true, correctB: true, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });
      assert.equal(s.id, "la-chatte");
    });

    it("meme-mise l'emporte sur un changement de tête", () => {
      const s = revealScript({ stakeA: "medium", stakeB: "medium", correctA: true, correctB: false, msA: 4000, msB: 6000, memeChoix: null, leadChanged: true, last: false });
      assert.equal(s.id, "meme-mise");
    });
  });
});

const SCENARIOS: [string, RevealFacts][] = [
  ["desert", { stakeA: "low", stakeB: "unsure", correctA: false, correctB: false, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false }],
  ["double-faute", { stakeA: "high", stakeB: "certain", correctA: false, correctB: false, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false }],
  ["pari-perdu", { stakeA: "certain", stakeB: "low", correctA: false, correctB: true, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false }],
  ["extremes", { stakeA: "certain", stakeB: "low", correctA: true, correctB: false, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false }],
  ["aucun-ne-cede", { stakeA: "certain", stakeB: "high", correctA: true, correctB: true, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false }],
  ["la-chatte", { stakeA: "low", stakeB: "unsure", correctA: true, correctB: true, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false }],
  ["photo-finish", { stakeA: "medium", stakeB: "high", correctA: true, correctB: true, msA: 4000, msB: 4300, memeChoix: null, leadChanged: false, last: false }],
  ["meme-mise", { stakeA: "unsure", stakeB: "unsure", correctA: false, correctB: true, msA: 4000, msB: 4500, memeChoix: null, leadChanged: false, last: false }],
  ["depassement", { stakeA: "medium", stakeB: "unsure", correctA: true, correctB: false, msA: 4000, msB: 6000, memeChoix: null, leadChanged: true, last: false }],
  ["verdict", { stakeA: "medium", stakeB: "unsure", correctA: true, correctB: false, msA: 4000, msB: 6000, memeChoix: null, leadChanged: false, last: true }],
  ["standard", { stakeA: "medium", stakeB: "high", correctA: false, correctB: true, msA: 4000, msB: 6000, memeChoix: null, leadChanged: false, last: false }],
  ["desert-2", { stakeA: "low", stakeB: "unsure", correctA: false, correctB: false, msA: 4000, msB: 4200, memeChoix: false, leadChanged: false, last: false }],
  ["photo-finish-2", { stakeA: "medium", stakeB: "medium", correctA: true, correctB: true, msA: 4000, msB: 4300, memeChoix: null, leadChanged: false, last: false }],
  ["silence", { stakeA: null, stakeB: null, correctA: null, correctB: null, msA: null, msB: null, memeChoix: null, leadChanged: false, last: false }],
  ["forfait", { stakeA: "high", stakeB: null, correctA: true, correctB: null, msA: 4000, msB: null, memeChoix: null, leadChanged: false, last: false }],
];

// These three invariants are what the "projecteur + rappel" reveal layout
// (components/quiz/duel-reveal.tsx) relies on to never show a blank
// projector or a graph before its time — if any script broke one of them,
// the UI would silently misbehave rather than throw.
describe("revealScript — invariants valables pour tous les scénarios", () => {
  for (const [label, facts] of SCENARIOS) {
    it(`${label} : la courbe, si elle paraît, ferme le script et n'y paraît qu'une fois`, () => {
      const script = revealScript(facts);
      const chartSteps = script.steps.filter((s) => s.add.chart);
      assert.ok(chartSteps.length <= 1, "le graphe ne doit jamais apparaître deux fois");
      if (chartSteps.length === 1) {
        assert.equal(script.steps.at(-1)?.add.chart, true, "le graphe doit être le tout dernier temps");
      }
    });

    it(`${label} : hors dépassement, la courbe est réservée à la dernière question`, () => {
      // La courbe est un résumé : elle closait chaque question, ce qui lui
      // donnait la moitié de l'écran pour deux points sur dix. Seul le
      // dépassement la garde en cours de duel — c'est son sujet même, la tête
      // qui change de main, et rien d'autre ne le raconte.
      const script = revealScript({ ...facts, last: false });
      assert.equal(
        script.steps.some((s) => s.add.chart),
        script.id === "depassement",
        `${script.id} : la courbe ne devrait paraître en cours de duel que pour un dépassement`,
      );
    });

    it(`${label} : les chapitres ne reculent jamais`, () => {
      const script = revealScript(facts);
      const avecCourbe = script.steps.some((s) => s.add.chart);
      let prev = 0;
      for (let i = 0; i < script.steps.length; i++) {
        const group = activeGroup(shownAt(script, i));
        assert.ok(group >= prev, `le chapitre a reculé de ${prev} à ${group} au temps ${i}`);
        prev = group;
      }
      assert.equal(prev, avecCourbe ? 4 : 3, "le dernier temps atteint la courbe si elle est là, le tableau sinon");
    });

    it(`${label} : jouée en dernier, la question gagne la courbe`, () => {
      const finale = revealScript({ ...facts, last: true });
      assert.equal(finale.steps.some((s) => s.add.chart), true, "la dernière question se termine toujours sur la courbe");
    });

    it(`${label} : shownAt() est monotone — rien ne redevient caché d'un temps à l'autre`, () => {
      const script = revealScript(facts);
      const keys = Object.keys(shownAt(script, 0)) as (keyof ReturnType<typeof shownAt>)[];
      let prevShown = shownAt(script, 0);
      for (let i = 1; i < script.steps.length; i++) {
        const shown = shownAt(script, i);
        for (const key of keys) assert.ok(!prevShown[key] || shown[key], `${key} est redevenu caché au temps ${i}`);
        prevShown = shown;
      }
    });
  }
});

// Régression : pari-perdu révèle la confiance du second joueur (stakeB)
// dans le même temps que sa bulle de réponse, une fois le chapitre
// "confiance" déjà quitté — c'est ce décalage qui a fait fuiter la
// confiance de l'adversaire dans le fil de rappel de duel-reveal.tsx avant
// que le correctif ne vérifie shown.stakeB en plus du chapitre actif (voir
// RecapRail). Ce test fige l'asymétrie elle-même, pas le correctif côté UI.
describe("revealScript — asymétrie de pari-perdu", () => {
  it("stakeB n'est révélé qu'après bubbleA, jamais avant ni en même temps", () => {
    const script = revealScript({ stakeA: "certain", stakeB: "low", correctA: false, correctB: true, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });
    assert.equal(script.id, "pari-perdu");

    const bubbleAStep = script.steps.findIndex((s) => s.add.bubbleA);
    const stakeBStep = script.steps.findIndex((s) => s.add.stakeB);
    assert.ok(bubbleAStep >= 0 && stakeBStep >= 0, "les deux temps doivent exister");
    assert.ok(stakeBStep > bubbleAStep, "stakeB doit être révélé après bubbleA, pas avant ni au même temps");
    assert.equal(shownAt(script, bubbleAStep).stakeB, false, "stakeB ne doit pas encore être vrai quand bubbleA apparaît");
  });
});

describe("la courbe d'un dépassement", () => {
  const dépassement = (extra: Partial<RevealFacts>): RevealFacts => ({
    stakeA: "certain",
    stakeB: "low",
    correctA: false,
    correctB: true,
    msA: 4_000,
    msB: 4_200,
    memeChoix: null,
    leadChanged: true,
    last: false,
    ...extra,
  });

  it("surgit quel que soit le scénario, dès que la tête change", () => {
    // Elle n'était posée que par le scénario « dépassement », qui est le
    // DERNIER servi : un dépassement qui était aussi un pari perdu, ou une
    // même mise, n'avait pas de courbe — et ce sont des cas courants. La
    // courbe suit maintenant l'événement, pas le récit qui l'entoure, comme
    // la frise des temps juste au-dessus.
    const pariPerdu = revealScript(dépassement({}));
    assert.equal(pariPerdu.id, "pari-perdu", "ce cas doit rester un pari perdu");
    assert.ok(
      pariPerdu.steps.some((e) => e.add.chart),
      "un pari perdu qui renverse la partie n'a pas sa courbe",
    );

    // Deux annonces moyennes : ni pari perdu (rien n'était annoncé haut), ni
    // désert (l'un a juste) — le scénario qu'il reste est « même mise ».
    const memeMise = revealScript(dépassement({ stakeA: "medium", stakeB: "medium", correctA: true, correctB: false }));
    assert.equal(memeMise.id, "meme-mise");
    assert.ok(memeMise.steps.some((e) => e.add.chart), "une même mise qui renverse la partie n'a pas sa courbe");
  });

  it("ne la pose pas deux fois sur la dernière question", () => {
    const derniere = revealScript(dépassement({ last: true }));
    assert.equal(derniere.steps.filter((e) => e.add.chart).length, 1);
  });

  it("laisse les questions sans dépassement s'en passer", () => {
    const calme = revealScript(dépassement({ leadChanged: false }));
    assert.equal(calme.steps.some((e) => e.add.chart), false);
  });
});

describe("stepAt / stepBoundaries", () => {
  const script = revealScript({ stakeA: "medium", stakeB: "high", correctA: true, correctB: false, msA: 4000, msB: 4200, memeChoix: null, leadChanged: false, last: false });

  it("reste sur le premier temps avant que le chrono ne démarre", () => {
    assert.equal(stepAt(script, 0), 0);
  });

  it("avance au bon temps exactement à la frontière, pas juste avant", () => {
    const bounds = stepBoundaries(script);
    assert.equal(stepAt(script, bounds[1] - 1), 0);
    assert.equal(stepAt(script, bounds[1]), 1);
  });

  it("se bloque sur le dernier temps au-delà de la durée totale", () => {
    assert.equal(stepAt(script, script.totalMs + 10_000), script.steps.length - 1);
  });

  it("debutDe donne l'instant exact où un bloc paraît", () => {
    // Le Banc s'en sert pour placer la course et le décompte dans le temps du
    // scénario plutôt que dans celui de leur montage : un temps faux d'un
    // cran, et la course repartirait de zéro au milieu.
    for (const quoi of ["points", "answer"] as const) {
      const debut = debutDe(script, quoi);
      assert.notEqual(debut, null, `« ${quoi} » devrait paraître dans ce scénario`);
      assert.equal(shownAt(script, stepAt(script, debut!))[quoi], true, `« ${quoi} » n'est pas là à son début`);
      if (debut! > 0) {
        assert.equal(shownAt(script, stepAt(script, debut! - 1))[quoi], false, `« ${quoi} » était déjà là avant`);
      }
    }
  });

  it("debutDe ne promet rien d'un bloc que le scénario ne montre pas", () => {
    // La courbe ne ferme que la dernière question : ailleurs, il n'y a pas
    // d'instant à donner, et rendre zéro la ferait paraître d'emblée.
    assert.equal(debutDe(script, "chart"), null);
  });

  it("stepBoundaries a un point de plus que de temps, cumulés dans l'ordre et se terminant à totalMs", () => {
    const bounds = stepBoundaries(script);
    assert.equal(bounds.length, script.steps.length + 1);
    assert.equal(bounds[0], 0);
    assert.equal(bounds.at(-1), script.totalMs);
  });
});

describe("les stickers proposés par le mode debug", () => {
  /**
   * Le tableau de bord liste les stickers du projecteur pour les rejouer un à
   * un. Cette liste vit dans le composant, loin de titleFor : si un identifiant
   * y était mal orthographié, ou si un sticker disparaissait du projecteur, le
   * bouton n'afficherait rien et rien ne le dirait.
   */
  const STICKERS = [
    "desert",
    "desert-2",
    "silence",
    "forfait",
    "photo-finish-2",
    "double-faute",
    "aucun-ne-cede",
    "extremes",
    "pari-perdu",
    "la-chatte",
    "meme-mise",
    "photo-finish",
    "depassement",
    "verdict",
  ];

  it("existent tous dans le projecteur", () => {
    const source = readFileSync(join(import.meta.dirname, "..", "..", "components", "quiz", "reveal", "headline.ts"), "utf8");
    for (const id of STICKERS) {
      assert.ok(source.includes(`case "${id}"`), `« ${id} » n'est plus un sticker du projecteur`);
    }
  });

  it("sont tous listés par le tableau de bord", () => {
    const panneau = readFileSync(
      join(import.meta.dirname, "..", "..", "components", "debug", "debug-panel.tsx"),
      "utf8",
    );
    for (const id of STICKERS) {
      assert.ok(panneau.includes(`id: "${id}"`), `« ${id} » manque au tableau de bord`);
    }
  });
});

describe("« Dernière question ! » — le sticker d'annonce", () => {
  /** Les mêmes faits, la dernière question mise à part. */
  const faits = (last: boolean): RevealFacts => ({
    stakeA: "certain",
    stakeB: "low",
    correctA: false,
    correctB: true,
    msA: 4000,
    msB: 6200,
    memeChoix: null,
    leadChanged: false,
    last,
  });

  it("ouvre la dernière question sur un temps muet, et le signale", () => {
    const s = revealScript(faits(true));
    assert.equal(s.lastCall, true);
    assert.deepEqual(s.steps[0].add, {}, "le premier temps n'ajoute rien : le sticker a la scène");
    assert.ok(s.steps[0].ms >= 1500, "trop court pour qu'on lise le sticker");
  });

  it("ne l'annonce pas sur les autres questions", () => {
    assert.ok(!revealScript(faits(false)).lastCall);
  });

  it("décale le sticker du scénario, qui tombe sur le même temps qu'avant", () => {
    // Le piège du temps ajouté en tête : stingerAfter désigne un rang, et
    // l'oublier ferait tomber le sticker une case trop tôt.
    const avant = revealScript(faits(false));
    const apres = revealScript(faits(true));
    assert.notEqual(avant.stingerAfter, null, "ce scénario a bien un sticker");
    assert.equal(apres.stingerAfter, avant.stingerAfter! + 1);
    assert.deepEqual(apres.steps[apres.stingerAfter!].add, avant.steps[avant.stingerAfter!].add);
  });

  it("compte le temps muet dans la durée totale", () => {
    // « Tout afficher » recule l'horloge de totalMs : l'oublier ferait sauter
    // le sticker d'annonce d'un écran et laisserait le dernier temps à moitié.
    const apres = revealScript(faits(true));
    assert.equal(
      apres.totalMs,
      apres.steps.reduce((n, s) => n + s.ms, 0),
    );
  });
});

// Les durées sont sorties du code dans un profil (lib/reveal/reglage.ts) pour
// que le Banc puisse les régler. Ces trois tests gardent l'opération : que la
// transcription n'ait rien changé, qu'aucun nombre ne soit resté en arrière, et
// que régler un temps règle vraiment quelque chose.
describe("revealScript — les durées viennent du profil", () => {
  it("le profil par défaut redonne exactement les durées d'avant", () => {
    // Vu rouge en changeant un seul nombre de REGLAGE_DEFAUT.
    // Six temps au lieu de trois : l'énoncé, les deux annonces, les deux
    // réponses, le verdict, puis le décompte. 6200 + 1200×4 + 2600 + 2600.
    const attendu: Record<string, number> = {
      desert: 16200,
      "desert-2": 16200,
      "double-faute": 16200,
      "pari-perdu": 16200,
      extremes: 16200,
      "aucun-ne-cede": 21600, // le récit + la frise, les deux ayant juste
      "la-chatte": 21600,
      "photo-finish": 18100,  // tempo éclair (×0,65), puis la frise à son rythme
      "photo-finish-2": 20000, // mises et réponses par paires : 1600 au lieu de 2×1200
      "meme-mise": 15400,     // un seul des deux a juste : pas de frise
      depassement: 19400,     // le récit + la courbe brève du dépassement
      standard: 16200,
      silence: 14600,         // l'énoncé, le verdict, deux paires vides, le décompte
      forfait: 15000,
    };
    for (const [label, facts] of SCENARIOS) {
      const script = revealScript({ ...facts, last: false });
      if (attendu[label] === undefined) continue;
      assert.equal(script.totalMs, attendu[label], `${label} a changé de durée`);
    }
  });

  it("chaque temps dit de quel réglage il sort, et dit vrai", () => {
    // Chaque champ du profil reçoit une valeur unique, et on vérifie que la
    // durée d'un temps est bien celle du réglage que sa clé désigne. Deux
    // défauts d'un coup : un nombre écrit en dur (aucune clé ne le rendrait),
    // et une clé qui ment — ce qui ferait surligner le mauvais curseur dans
    // le Banc. Vu rouge en remettant `ms: 3200` dans la branche du
    // dépassement, puis en échangeant deux clés de « pari perdu ».
    let n = 0;
    const marque = () => 1000 + 7 * n++;
    const temps = {
      question: marque(), mise: marque(), misesEnsemble: marque(), reponse: marque(),
      reponsesEnsemble: marque(), verdict: marque(), points: marque(), frise: marque(),
      courbe: marque(), courbeDepassement: marque(), dernierAppel: marque(),
    };
    for (const [label, facts] of SCENARIOS) {
      for (const dernier of [false, true]) {
        const script = revealScript({ ...facts, last: dernier }, temps);
        // Deux récits ont un tempo à eux — « Le duel serré » et « La
        // dernière ». Chez eux la durée n'est plus celle du réglage mais son
        // multiple, et c'est la clé qu'on vérifie, pas le nombre.
        const tempo = script.id === "photo-finish" ? 0.65 : script.id === "verdict" ? 1.25 : 1;
        for (const step of script.steps) {
          const attendu = step.cle === "question" || step.cle === "frise" || step.cle === "courbe"
            || step.cle === "courbeDepassement" || step.cle === "dernierAppel"
            ? temps[step.cle]
            : Math.round(temps[step.cle] * tempo);
          assert.equal(step.ms, attendu, `${label} : le temps « ${step.cle} » ne vaut pas ce que le profil dit`);
        }
      }
    }
  });

  it("changer un temps du profil change le scénario", () => {
    const base = revealScript(SCENARIOS[0][1]);
    const rallonge = revealScript(SCENARIOS[0][1], { ...REGLAGE_DEFAUT.temps, question: REGLAGE_DEFAUT.temps.question + 5000 });
    assert.equal(rallonge.totalMs, base.totalMs + 5000);
    assert.equal(stepBoundaries(rallonge)[1], stepBoundaries(base)[1] + 5000);
  });
});
