import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Confidence } from "@/lib/quiz/confidence";
import type { QuestionAuProjecteur } from "./reveal";
import {
  AVANT_LES_TRAPPES_MS,
  FACE_A_FACE_FINALE_MS,
  FACE_A_FACE_MS,
  seriesAvant,
  textesSi,
  TRAPPE_MS,
  TRAPPE_VIDE_MS,
  trappesDe,
  tuileAllumee,
} from "./trappes";

const JOUEURS = ["toi", "bip", "pixel", "watt", "boulon", "circuit"];
const TUILES = ["La Seine", "La Loire", "Le Rhône", "La Garonne"];
type Rep = [choix: string, confidence: Confidence, ms: number];

/** Le plus long fleuve de France : la Loire. Bip a tout misé sur la Seine. */
function question(reps: Record<string, Rep>, extra: Partial<QuestionAuProjecteur> = {}): QuestionAuProjecteur {
  const reponses: QuestionAuProjecteur["reponses"] = {};
  for (const [u, [choice, confidence, ms]] of Object.entries(reps)) reponses[u] = { choice, confidence, ms, correct: choice === "La Loire" };
  return { questionId: "fleuve", answer: "La Loire", choices: [...TUILES], reponses, points: {}, cumul: {}, vitesse: null, ...extra };
}
const VOTES: Record<string, Rep> = {
  toi: ["La Loire", "high", 4_600],
  pixel: ["La Loire", "certain", 5_000],
  bip: ["La Seine", "certain", 2_800],
  watt: ["Le Rhône", "unsure", 6_100],
  boulon: ["La Seine", "low", 7_400],
  circuit: ["La Garonne", "high", 3_900],
};
const AVANT = { bip: 38, toi: 35, pixel: 34, watt: 33, boulon: 29, circuit: 27 };
const SANS_SERIE = Object.fromEntries(JOUEURS.map((u) => [u, 0]));
const FIN_CHUTE = 1_540;

const trappes = (q: QuestionAuProjecteur, extra: Partial<Parameters<typeof trappesDe>[0]> = {}) =>
  trappesDe({ ligne: q, tuiles: TUILES, joueurs: JOUEURS, avant: AVANT, series: SANS_SERIE, finChute: FIN_CHUTE, finale: false, moi: "toi", ...extra });

describe("les trappes", () => {
  it("les mauvaises tuiles tombent une à une, puis deux se font face, puis la bonne s'allume", () => {
    const t = trappes(question(VOTES));
    const face = t.face!;
    assert.ok(face.tuiles.includes("La Loire"), "la bonne est toujours du face-à-face");
    const eliminees = TUILES.filter((x) => !face.tuiles.includes(x));
    assert.equal(eliminees.length, 2);
    const [premiere, seconde] = eliminees.sort((a, b) => t.quand[a] - t.quand[b]);
    assert.equal(t.quand[premiere], FIN_CHUTE + AVANT_LES_TRAPPES_MS);
    assert.equal(t.quand[seconde], t.quand[premiere] + TRAPPE_MS, "une trappe pleine dure son temps");
    assert.equal(face.debut, t.quand[seconde] + TRAPPE_MS);
    assert.equal(face.fin, face.debut + FACE_A_FACE_MS);
    const adversaire = face.tuiles.find((x) => x !== "La Loire")!;
    assert.equal(t.quand[adversaire], face.fin);
    assert.ok(t.verdict > face.fin);
    assert.equal(t.quand["La Loire"], t.verdict);
  });

  it("de la plus légère à la plus lourde, et une tuile vide plus vite", () => {
    // Le Rhône vide, la Garonne avec une figure, la Seine avec un 🎯 : quel
    // que soit l'adversaire tiré, les éliminées tombent dans l'ordre du poids.
    const q = (id: string) =>
      question({ toi: ["La Loire", "high", 4_000], bip: ["La Seine", "certain", 2_000], watt: ["La Garonne", "medium", 3_000] }, { questionId: id });
    const poids: Record<string, number> = { "Le Rhône": 0, "La Garonne": 1, "La Seine": 2 };
    let videPuisPleine = 0;
    for (let k = 0; k < 20; k++) {
      const t = trappesDe({ ligne: q(`q-${k}`), tuiles: TUILES, joueurs: ["toi", "bip", "watt"], avant: {}, series: {}, finChute: 0, finale: false, moi: "toi" });
      const [a, b] = TUILES.filter((x) => !t.face!.tuiles.includes(x)).sort((x, y) => t.quand[x] - t.quand[y]);
      assert.ok(poids[a] < poids[b], `q-${k} : ${a} avant ${b}`);
      if (a === "Le Rhône") {
        videPuisPleine++;
        assert.equal(t.quand[b] - t.quand[a], TRAPPE_VIDE_MS, "une tuile vide tombe plus vite");
      }
    }
    assert.ok(videPuisPleine > 0, "le cas s'est présenté");
  });

  it("le face-à-face ne se devine pas : son adversaire ne dépend pas des votes", () => {
    const autres = trappes(question({ ...VOTES, watt: ["La Seine", "certain", 2_000], circuit: ["La Seine", "high", 2_500] }));
    assert.deepEqual(autres.face!.tuiles, trappes(question(VOTES)).face!.tuiles);
  });

  it("d'une question à l'autre, l'adversaire change — ce n'est pas toujours la plus chargée", () => {
    const adversaires = new Set(
      Array.from({ length: 30 }, (_, k) => {
        const t = trappes(question(VOTES, { questionId: `q-${k}` }));
        return t.face!.tuiles.find((x) => x !== "La Loire");
      }),
    );
    assert.equal(adversaires.size, 3);
  });

  it("la finale fait durer le face-à-face", () => {
    const t = trappes(question(VOTES), { finale: true });
    assert.equal(t.face!.fin - t.face!.debut, FACE_A_FACE_FINALE_MS);
  });

  it("une réponse libre garde le verdict d'avant, toutes les tuiles ensemble", () => {
    const t = trappes(question(VOTES, { choices: null }));
    assert.equal(t.face, null);
    assert.equal(t.verdict, FIN_CHUTE + 700);
    assert.ok(Object.values(t.quand).every((x) => x === t.verdict));
  });

  it("à deux propositions, pas de trappe : le face-à-face d'emblée", () => {
    const q = question({ toi: ["La Loire", "high", 4_000], bip: ["La Seine", "certain", 2_000] }, { choices: ["La Seine", "La Loire"] });
    const t = trappesDe({ ligne: q, tuiles: ["La Seine", "La Loire"], joueurs: ["toi", "bip"], avant: {}, series: {}, finChute: 0, finale: false, moi: "toi" });
    assert.equal(t.face!.debut, AVANT_LES_TRAPPES_MS);
    assert.deepEqual(t.chutes.length, 1, "seule l'adversaire tombe");
  });

  it("pas de face-à-face entre deux tuiles où personne n'est : elles tombent avec les autres (Tony, 9 décembre 2026)", () => {
    // Toute la table sur la Seine : la Loire est vide, et l'adversaire tiré l'est souvent aussi.
    const tous = Object.fromEntries(JOUEURS.map((u): [string, Rep] => [u, ["La Seine", "medium", 3_000]]));
    let sansFace = 0;
    let avecFace = 0;
    for (let k = 0; k < 30; k++) {
      const t = trappes(question(tous, { questionId: `vide-${k}` }));
      if (t.face) {
        avecFace++;
        assert.ok(t.face.tuiles.includes("La Seine"), `vide-${k} : un face-à-face oppose au moins une tuile habitée`);
        continue;
      }
      sansFace++;
      assert.equal(t.chutes.length, 2, "deux trappes au plus, sans adversaire à part");
      const derniere = Math.max(...TUILES.filter((x) => x !== "La Loire").map((x) => t.quand[x]));
      assert.ok(derniere < t.verdict, "les trois fausses tombent avant que la bonne ne s'allume");
      assert.equal(t.quand["La Loire"], t.verdict);
    }
    assert.ok(sansFace > 0 && avecFace > 0, `les deux cas se sont présentés (${sansFace} sans, ${avecFace} avec)`);
  });

  it("un 🎯 qui tombe fait un choc", () => {
    const t = trappes(question(VOTES));
    const seine = t.chutes.find((c) => c.tuiles.includes("La Seine"))!;
    assert.equal(seine.choc, true);
  });
});

describe("« Si c'est… »", () => {
  it("dit qui mènerait de chaque côté, sans dire lequel est le bon", () => {
    const q = question(VOTES);
    assert.deepEqual(textesSi(["La Seine", "La Loire"], q, JOUEURS, AVANT, SANS_SERIE, "toi", false), [
      "Si c’est ça : Bip garde la tête",
      "Si c’est ça : tu prends la tête",
    ]);
  });

  it("à la dernière question, on gagne la partie", () => {
    const q = question(VOTES);
    assert.deepEqual(textesSi(["La Seine", "La Loire"], q, JOUEURS, AVANT, SANS_SERIE, "toi", true), [
      "Si c’est ça : Bip gagne la partie",
      "Si c’est ça : tu gagnes la partie",
    ]);
  });

  it("la série compte : elle peut faire basculer la tête", () => {
    // À égalité de tout, sauf la série de Pixel.
    const q = question({ pixel: ["La Loire", "medium", 5_000], bip: ["La Seine", "medium", 5_000] });
    const sansSerie = textesSi(["La Seine", "La Loire"], q, ["pixel", "bip"], { pixel: 20, bip: 25 }, { pixel: 0, bip: 0 }, "personne", false);
    const avecSerie = textesSi(["La Seine", "La Loire"], q, ["pixel", "bip"], { pixel: 20, bip: 25 }, { pixel: 4, bip: 0 }, "personne", false);
    assert.equal(sansSerie[1], "Si c’est ça : égalité en tête");
    assert.equal(avecSerie[1], "Si c’est ça : Pixel prend la tête");
  });
});

describe("la lumière du face-à-face", () => {
  it("passe d'une tuile à l'autre, de plus en plus vite, et seulement pendant le face-à-face", () => {
    const face = { tuiles: ["A", "B"] as [string, string], debut: 1_000, fin: 3_400, si: ["", ""] as [string, string] };
    assert.equal(tuileAllumee(face, 999), null);
    assert.equal(tuileAllumee(face, 3_400), null);
    assert.equal(tuileAllumee(face, 1_000), "A");
    const changements: number[] = [];
    let avant = tuileAllumee(face, 1_000);
    for (let t = 1_000; t < 3_400; t += 10) {
      const x = tuileAllumee(face, t);
      if (x !== avant) changements.push(t);
      avant = x;
    }
    assert.ok(changements.length >= 6);
    const ecarts = changements.slice(1).map((t, k) => t - changements[k]);
    assert.ok(ecarts[ecarts.length - 1] < ecarts[0], "la lumière accélère");
  });
});

describe("les séries d'avant", () => {
  it("comptent les bonnes réponses d'affilée, qu'un silence ou une erreur remet à zéro", () => {
    const juste = { correct: true, choice: "A", ms: 1, confidence: null };
    const faux = { correct: false, choice: "B", ms: 1, confidence: null };
    const recap = [{ reponses: { a: juste, b: juste } }, { reponses: { a: faux, b: juste } }, { reponses: { a: juste } }, { reponses: { a: juste, b: juste } }];
    assert.deepEqual(seriesAvant(recap, 3, ["a", "b"]), { a: 1, b: 0 });
    assert.deepEqual(seriesAvant(recap, 2, ["a", "b"]), { a: 0, b: 2 });
  });
});
