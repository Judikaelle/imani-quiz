import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Confidence } from "@/lib/quiz/confidence";
import {
  BASCULES_AU_PLUS,
  classementFinal,
  emotesDe,
  etatA,
  FORT_MS,
  mancheDe,
  PAS_MS,
  type QuestionDuRecap,
  raisonDe,
  sonsDe,
  sonsDesEmotes,
  tempsDe,
} from "./recap-gros-plan";

const nom = (u: string) => u[0].toUpperCase() + u.slice(1);

interface Fait {
  pts: number;
  juste?: boolean;
  mise?: Confidence;
  choix?: string;
}

/**
 * Une partie écrite à la main : pour chaque question, ce que chacun y a fait.
 * Juste dès que la question rapporte plus de 5, sauf mention contraire.
 */
function partie(joueurs: string[], questions: Record<string, Fait | number>[], vitesse: (string | null)[] = []): QuestionDuRecap[] {
  const cumul = Object.fromEntries(joueurs.map((u) => [u, 0]));
  return questions.map((q, k) => {
    const reponses: QuestionDuRecap["reponses"] = {};
    const points: Record<string, number> = {};
    for (const u of joueurs) {
      const f: Fait = typeof q[u] === "number" ? { pts: q[u] as number } : (q[u] as Fait);
      const juste = f.juste ?? f.pts > 5;
      reponses[u] = { correct: juste, choice: f.choix ?? (juste ? "bonne" : "fausse"), ms: 3_000, confidence: f.mise ?? "medium" };
      points[u] = f.pts;
      cumul[u] += f.pts;
    }
    return {
      reponses,
      points,
      cumul: { ...cumul },
      vitesse: vitesse[k] ?? null,
      answer: "bonne",
      question: { question: `Question ${k + 1} ?`, documentTitle: "Histoire" },
    };
  });
}

describe("la partie lue dans le récapitulatif", () => {
  it("trace le score de chacun, de zéro à la dernière question", () => {
    const M = mancheDe(partie(["lea", "tom"], [{ lea: 10, tom: 5 }, { lea: 10, tom: 12 }]), ["lea", "tom"], ["lea"], nom);
    assert.deepEqual(M.S, [
      [0, 10, 20],
      [0, 5, 17],
    ]);
  });

  it("à égalité, garde le rang d'avant", () => {
    const M = mancheDe(partie(["lea", "tom"], [{ lea: 5, tom: 10 }, { lea: 10, tom: 5 }]), ["lea", "tom"], ["lea"], nom);
    assert.deepEqual(
      M.R.map((r) => r[2]),
      [1, 0],
    );
  });

  it("nomme le gagnant du classement de la partie, départage compris", () => {
    // 20 partout : le classement (`classer`) a départagé Tom. La bannière doit dire la même chose.
    const M = mancheDe(partie(["lea", "tom"], [{ lea: 10, tom: 10 }, { lea: 10, tom: 10 }]), ["lea", "tom"], ["tom"], nom);
    assert.deepEqual(M.gagnants, [1]);
  });
});

describe("les basculements", () => {
  const joueurs = ["lea", "tom", "zoe"];
  // Dix questions : les trois premières installent la partie.
  const dix = (fin: Record<string, Fait | number>[]) =>
    partie(joueurs, [...Array.from({ length: 10 - fin.length }, () => ({ lea: 10, tom: 9, zoe: 8 })), ...fin]);

  it("quelqu'un passe en tête : la personne doublée est la victime", () => {
    const M = mancheDe(dix([{ lea: 5, tom: 20, zoe: 8 }, { lea: 10, tom: 10, zoe: 8 }]), joueurs, ["tom"], nom);
    const b = M.bascules.find((x) => x.type === "tete");
    assert.equal(b?.q, 9);
    assert.equal(M.joueurs[b!.heros], "tom");
    assert.equal(M.joueurs[b!.victime!], "lea");
  });

  it("le dernier basculement de qui gagne est le coup décisif", () => {
    const M = mancheDe(dix([{ lea: 5, tom: 20, zoe: 8 }, { lea: 10, tom: 10, zoe: 8 }]), joueurs, ["tom"], nom);
    assert.equal(M.bascules.at(-1)?.decisif, true);
    assert.equal(M.bascules.at(-1)?.titre, "Tom : le coup décisif");
  });

  it("rejoindre la tête à la dernière question a son gros plan, sur le fil", () => {
    // Avant, une égalité en tête ne comptait pour personne.
    const M = mancheDe(dix([{ lea: 10, tom: 19, zoe: 8 }]), joueurs, ["lea", "tom"], nom);
    const b = M.bascules.at(-1)!;
    assert.equal(b.type, "rejoint");
    assert.equal(b.q, 10);
    assert.equal(b.titre, "Tom rejoint Lea, sur le fil");
  });

  it("une mise à fond ratée qui coûte deux places est une dégringolade", () => {
    // Tom mène de bout en bout ; Lea, deuxième, mise tout, se trompe, et finit quatrième.
    const quatre = ["tom", "lea", "zoe", "max"];
    const M = mancheDe(
      partie(quatre, [
        ...Array.from({ length: 8 }, () => ({ tom: 12, lea: 10, zoe: 9, max: 8 })),
        { tom: 12, lea: { pts: -10, mise: "certain" as const }, zoe: 9, max: 8 },
        { tom: 12, lea: 10, zoe: 9, max: 8 },
      ]),
      quatre,
      ["tom"],
      nom,
    );
    const chute = M.bascules.find((b) => b.type === "chute");
    assert.equal(M.joueurs[chute!.heros], "lea");
    assert.equal(chute!.perte, 2);
    assert.equal(chute!.raison.collant, "Pari perdu");
    assert.equal(chute!.titre, "Lea dégringole");
  });

  it(`en garde ${BASCULES_AU_PLUS} au plus, et aucun pendant l'installation sauf le décisif`, () => {
    // La tête change à chaque question.
    const M = mancheDe(
      partie(
        ["lea", "tom"],
        Array.from({ length: 10 }, (_, k) => (k % 2 ? { lea: 0, tom: 30 } : { lea: 25, tom: 0 })),
      ),
      ["lea", "tom"],
      ["tom"],
      nom,
    );
    assert.equal(M.bascules.length, BASCULES_AU_PLUS);
    assert.ok(M.bascules.every((b) => b.decisif || b.q > 3));
  });

  it("ignore une prise de tête pendant l'installation de la partie", () => {
    // Tom passe devant à la question 2, puis Lea reprend la tête à la 6 et la garde.
    const M = mancheDe(
      partie(["lea", "tom"], [
        { lea: 10, tom: 6 },
        { lea: 0, tom: 10 },
        { lea: 6, tom: 6 },
        { lea: 6, tom: 6 },
        { lea: 6, tom: 6 },
        { lea: 12, tom: 0 },
        ...Array.from({ length: 4 }, () => ({ lea: 6, tom: 6 })),
      ]),
      ["lea", "tom"],
      ["lea"],
      nom,
    );
    assert.deepEqual(
      M.bascules.map((b) => b.q),
      [6],
    );
  });

  it("passe le croisement entre la question d'avant et la sienne", () => {
    const M = mancheDe(dix([{ lea: 5, tom: 20, zoe: 8 }, { lea: 10, tom: 10, zoe: 8 }]), joueurs, ["tom"], nom);
    const b = M.bascules[0];
    assert.ok(b.qf > b.q - 1 && b.qf < b.q);
  });
});

describe("la raison d'un basculement", () => {
  // Une partie de trois, où Tom passe devant Lea à la question 2.
  const raison = (q2: Record<string, Fait | number>, vitesse: string | null = null) => {
    const M = mancheDe(partie(["lea", "tom", "zoe"], [{ lea: 10, tom: 9, zoe: 0 }, q2], [null, vitesse]), ["lea", "tom", "zoe"], ["tom"], nom);
    return raisonDe(M, 2, 1, 0, nom).collant;
  };

  it("la seule bonne réponse de la table, d'abord", () => {
    assert.equal(raison({ lea: { pts: -2, mise: "certain" }, tom: 12, zoe: 0 }, "tom"), "Envers et contre tous");
  });
  it("puis le pari perdu de qui est doublé", () => {
    assert.equal(raison({ lea: { pts: -2, mise: "certain" }, tom: 12, zoe: 10 }, "tom"), "Pari perdu");
  });
  it("puis le point de vitesse", () => {
    assert.equal(raison({ lea: 5, tom: 12, zoe: 10 }, "tom"), "Éclair");
  });
  it("puis le meilleur score de la question", () => {
    assert.equal(raison({ lea: 5, tom: 12, zoe: 10 }, "zoe"), "Joli coup");
  });
  it("et sinon, un nouveau leader", () => {
    assert.equal(raison({ lea: 0, tom: 12, zoe: 20 }, "zoe"), "Nouveau leader");
  });
});

describe("le temps du récap", () => {
  const joueurs = ["lea", "tom"];
  const calme = partie(joueurs, Array.from({ length: 5 }, () => ({ lea: 10, tom: 5 })));
  const agitee = partie(joueurs, [{ lea: 10, tom: 5 }, { lea: 10, tom: 5 }, { lea: 10, tom: 5 }, { lea: 0, tom: 30 }, { lea: 5, tom: 5 }]);

  it("un basculement prend son temps : la caméra plonge, dessine, tient, recule", () => {
    const a = tempsDe(mancheDe(calme, joueurs, ["lea"], nom));
    const b = tempsDe(mancheDe(agitee, joueurs, ["tom"], nom));
    assert.equal(mancheDe(agitee, joueurs, ["tom"], nom).bascules.length, 1);
    assert.ok(b.sacre - a.sacre >= FORT_MS - PAS_MS - 500, `${b.sacre - a.sacre}`);
  });

  it("finit sur toute la courbe, le classement lu", () => {
    const M = mancheDe(agitee, joueurs, ["tom"], nom);
    const T = tempsDe(M);
    assert.equal(etatA(M, T, T.fin).qt, M.Q);
    assert.ok(T.fin > T.classement && T.classement > T.sacre);
  });

  it("sans mouvement, la caméra ne plonge jamais", () => {
    const M = mancheDe(agitee, joueurs, ["tom"], nom);
    const T = tempsDe(M);
    const milieu = T.t0[0] + FORT_MS / 2;
    assert.ok(etatA(M, T, milieu).k > 0.5);
    assert.equal(etatA(M, T, milieu, false).k, 0);
  });

  it("chaque son a son instant, une fois", () => {
    const M = mancheDe(agitee, joueurs, ["tom"], nom);
    const cles = sonsDe(M, tempsDe(M)).map((s) => s.cle);
    assert.equal(new Set(cles).size, cles.length);
  });

  it("au sacre, qui gagne fait la fête puis dit GG", () => {
    const M = mancheDe(agitee, joueurs, ["tom"], nom);
    const T = tempsDe(M);
    const tom = emotesDe(M, T).filter((e) => e.p === 1 && e.t0 > T.sacre);
    assert.deepEqual(
      tom.map((e) => e.texte),
      ["🎉", "GG"],
    );
  });
});

describe("les sons des emotes du récap", () => {
  const joueurs = ["lea", "tom"];
  const agitee = partie(joueurs, [{ lea: 10, tom: 5 }, { lea: 10, tom: 5 }, { lea: 10, tom: 5 }, { lea: 0, tom: 30 }, { lea: 5, tom: 5 }]);

  it("chaque bulle sonne à son instant, avec son texte, pour qui la dit", () => {
    const M = mancheDe(agitee, joueurs, ["tom"], nom);
    const T = tempsDe(M);
    const bulles = emotesDe(M, T);
    assert.ok(bulles.length >= 4, `${bulles.length} bulles`);
    assert.deepEqual(
      sonsDesEmotes(M, T).map((s) => [s.t, s.texte, s.username]),
      bulles.map((e) => [e.t0, e.texte, M.joueurs[e.p]]),
    );
  });

  it("la fête puis le GG du même joueur font deux sons, pas un", () => {
    const M = mancheDe(agitee, joueurs, ["tom"], nom);
    const cles = sonsDesEmotes(M, tempsDe(M)).map((s) => s.cle);
    assert.equal(new Set(cles).size, cles.length);
  });
});

describe("le classement final", () => {
  it("suit le classement de la partie et dit l'écart", () => {
    const joueurs = ["lea", "tom", "zoe"];
    const M = mancheDe(partie(joueurs, [{ lea: 10, tom: 12, zoe: 5 }]), joueurs, ["tom"], nom);
    const L = classementFinal(M, [
      { username: "tom", rang: 1 },
      { username: "lea", rang: 2 },
      { username: "zoe", rang: 3 },
    ]);
    assert.deepEqual(
      L.map((l) => [M.joueurs[l.p], l.ecart]),
      [
        ["tom", "en tête"],
        ["lea", "à 2 pts"],
        ["zoe", "à 7 pts"],
      ],
    );
  });
});
