import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Confidence } from "@/lib/quiz/confidence";
import { DUREE_DU_PODIUM_MS } from "./podium";
import { REPLI_DU_REVEAL_MS } from "./regles";
import {
  DEBUT_DES_TUILES_MS,
  formatDuProjecteur,
  friseDe,
  histoireDe,
  mouvementsDe,
  PAUSE_APRES_LA_QUESTION_MS,
  quandLesAutresAvancent,
  VEDETTE_EN_PLACE_MS,
  VEDETTES_DE_L_ARENE_APRES_MS,
  type QuestionAuProjecteur,
  rangsDe,
} from "./reveal";

type Rep = [correct: boolean, choice: string, ms: number, confidence?: Confidence];

/** Une question au projecteur, écrite en une ligne par joueur. */
function question(reponses: Record<string, Rep | undefined>, extra: Partial<QuestionAuProjecteur> = {}): QuestionAuProjecteur {
  const r: QuestionAuProjecteur["reponses"] = {};
  const points: Record<string, number> = {};
  for (const [u, rep] of Object.entries(reponses)) {
    if (!rep) continue;
    r[u] = { correct: rep[0], choice: rep[1], ms: rep[2], confidence: rep[3] ?? "medium" };
    points[u] = rep[0] ? 10 : 5;
  }
  return { questionId: "q1", answer: "Canberra", choices: ["Sydney", "Canberra", "Melbourne", "Perth"], reponses: r, points, cumul: points, vitesse: null, ...extra };
}

describe("ce qu'une question raconte à plusieurs", () => {
  it("le seul à avoir juste passe en vedette, contre tous", () => {
    const h = histoireDe(
      question({ a: [true, "Canberra", 4_000], b: [false, "Sydney", 3_000], c: [false, "Perth", 2_000] }),
      ["a", "b", "c"],
    );
    assert.equal(h.vedettes[0]?.username, "a");
    assert.equal(h.vedettes[0]?.sticker.titre, "Envers et contre tous");
  });

  it("à deux, une seule bonne réponse n'est pas « contre tous » : c'est un duel", () => {
    const h = histoireDe(question({ a: [true, "Canberra", 4_000], b: [false, "Sydney", 3_000] }), ["a", "b"]);
    assert.notEqual(h.vedettes[0]?.sticker.titre, "Envers et contre tous");
  });

  it("jamais plus de deux vedettes, même quand trois histoires se présentent", () => {
    const h = histoireDe(
      question(
        { a: [true, "Canberra", 4_000], b: [false, "Sydney", 3_000, "certain"], c: [false, "Perth", 2_000] },
        // Incohérent exprès : un point de vitesse sans deuxième bonne réponse.
        { vitesse: "c" },
      ),
      ["a", "b", "c"],
    );
    assert.deepEqual(
      h.vedettes.map((v) => v.username),
      ["a", "b"],
    );
  });

  it("le pari perdu va à la plus grosse certitude, puis au plus rapide", () => {
    const h = histoireDe(
      question({
        a: [true, "Canberra", 4_000],
        b: [true, "Canberra", 5_000],
        c: [false, "Sydney", 3_000, "high"],
        d: [false, "Perth", 6_000, "certain"],
        e: [false, "Perth", 2_000, "certain"],
      }),
      ["a", "b", "c", "d", "e"],
    );
    assert.deepEqual(
      h.vedettes.map((v) => [v.username, v.sticker.titre]),
      [["e", "Pari perdu"]],
    );
  });

  it("l'éclair va à qui a eu le point de vitesse, et deux vedettes au plus", () => {
    const h = histoireDe(
      question(
        { a: [true, "Canberra", 1_000], b: [false, "Sydney", 2_000, "certain"], c: [false, "Sydney", 3_000], d: [false, "Perth", 4_000] },
        { vitesse: "a" },
      ),
      ["a", "b", "c", "d"],
    );
    // `a` est aussi le seul juste : une vedette par joueur, jamais deux fois le même.
    assert.deepEqual(
      h.vedettes.map((v) => v.username),
      ["a", "b"],
    );
  });

  it("le troupeau : une majorité sur la même mauvaise réponse", () => {
    const h = histoireDe(
      question({ a: [true, "Canberra", 1_000], b: [false, "Sydney", 2_000], c: [false, "Sydney", 3_000], d: [false, "Perth", 4_000] }),
      ["a", "b", "c", "d"],
    );
    assert.equal(h.troupeau?.choice, "Sydney");
    const sansMajorite = histoireDe(
      question({ a: [true, "Canberra", 1_000], b: [true, "Canberra", 2_000], c: [false, "Sydney", 3_000], d: [false, "Perth", 4_000], e: [false, "Sydney", 5_000] }),
      ["a", "b", "c", "d", "e"],
    );
    assert.equal(sansMajorite.troupeau, null, "deux sur cinq ne font pas une majorité");
  });

  it("hécatombe quand personne n'a juste, carton plein quand tous l'ont — sans compter les partis muets", () => {
    const personne = histoireDe(question({ a: [false, "Sydney", 1_000], b: [false, "Perth", 2_000] }), ["a", "b"]);
    assert.equal(personne.surEnonce?.titre, "Hécatombe");
    const tous = histoireDe(question({ a: [true, "Canberra", 1_000], b: [true, "Canberra", 2_000], parti: undefined }), ["a", "b", "parti"]);
    assert.equal(tous.surEnonce?.titre, "Carton plein");
  });

  it("faute d'histoire, le meilleur coup de la question", () => {
    const q = question({ a: [true, "Canberra", 3_000], b: [true, "Canberra", 5_000] });
    q.points = { a: 9, b: 12 };
    const h = histoireDe(q, ["a", "b"]);
    assert.deepEqual(
      h.vedettes.map((v) => [v.username, v.sticker.titre]),
      [["b", "Joli coup"]],
    );
  });

  it("un joueur parti n'est jamais en vedette", () => {
    const h = histoireDe(
      question({ parti: [true, "Canberra", 4_000], b: [false, "Sydney", 3_000], c: [false, "Perth", 2_000, "certain"] }),
      ["parti", "b", "c"],
      ["parti"],
    );
    assert.deepEqual(
      h.vedettes.map((v) => v.username),
      ["c"],
    );
  });

  it("la même question donne la même histoire, rareté comprise — sur tous les écrans", () => {
    const q = question({ a: [true, "Canberra", 4_000], b: [false, "Sydney", 3_000], c: [false, "Perth", 2_000] });
    assert.deepEqual(histoireDe(q, ["a", "b", "c"]), histoireDe(q, ["a", "b", "c"]));
  });
});

describe("le classement qui bouge", () => {
  it("deux scores égaux partagent leur rang, et le suivant saute", () => {
    const r = rangsDe({ a: 10, b: 10, c: 4 }, ["a", "b", "c"]);
    assert.deepEqual([r.get("a"), r.get("b"), r.get("c")], [1, 1, 3]);
  });

  it("une remontée de deux places passe avant tout le reste", () => {
    const m = mouvementsDe({ a: 30, b: 20, c: 10 }, { a: 30, b: 20, c: 40 }, ["a", "b", "c"], "q");
    assert.equal(m.sticker?.titre, "Remontada");
    assert.equal(m.sticker?.username, "c");
  });

  it("un changement de tête, faute de remontée", () => {
    const m = mouvementsDe({ a: 30, b: 25, c: 10 }, { a: 30, b: 35, c: 12 }, ["a", "b", "c"], "q");
    assert.equal(m.sticker?.titre, "Nouveau leader");
    assert.equal(m.sticker?.username, "b");
  });

  it("à la première question, ni flèche ni sticker : il n'y avait pas de classement avant", () => {
    const m = mouvementsDe(null, { a: 10, b: 5, c: 5 }, ["a", "b", "c"], "q");
    assert.equal(m.sticker, null);
    assert.ok(m.lignes.every((l) => l.rangAvant === l.rangApres), "personne ne « descend » d'une première place partagée à zéro");
  });

  it("un joueur parti ne reçoit pas de sticker de rang", () => {
    // Sans l'exclusion, sa chute de la 2e à la 4e place vaudrait une Dégringolade.
    const m = mouvementsDe(
      { a: 40, parti: 35, b: 30, c: 20 },
      { a: 45, b: 36, c: 34, parti: 0 },
      ["a", "b", "c", "parti"],
      "q",
      ["parti"],
    );
    assert.equal(m.sticker, null, "sa chute n'est que la saignée de ses silences");
  });

  it("une chute de deux places, faute de remontée ou de nouvelle tête", () => {
    // b passe de 2e à 4e ; c et d ne gagnent qu'une place ; a reste en tête.
    const m = mouvementsDe({ a: 50, b: 30, c: 29, d: 28 }, { a: 50, b: 30, c: 35, d: 34 }, ["a", "b", "c", "d"], "q");
    assert.equal(m.sticker?.titre, "Dégringolade");
    assert.equal(m.sticker?.username, "b");
  });

  it("rien n'a bougé : pas de sticker", () => {
    const m = mouvementsDe({ a: 30, b: 20 }, { a: 35, b: 25 }, ["a", "b"], "q");
    assert.equal(m.sticker, null);
  });
});

describe("la frise d'une question", () => {
  const sans = { vedettes: [], surEnonce: null, troupeau: null };
  it("les temps se suivent", () => {
    const f = friseDe(sans, 4);
    assert.ok(f.tuiles < f.verdict && f.verdict < f.tableau && f.tableau < f.fin);
    assert.equal(f.vedettes, null);
  });

  it("au bout des trappes, le verdict tombe quand elles le disent, et tout le reste suit", () => {
    // Le même format des deux côtés : l'Arène, par défaut depuis le 14/11, garde en plus le temps du grand reclassement.
    const avant = friseDe(sans, 6, "urnes");
    const apres = friseDe(sans, 6, "urnes", 800, avant.verdict + 6_000);
    assert.equal(apres.verdict, avant.verdict + 6_000);
    assert.equal(apres.tableau - avant.tableau, 6_000);
    assert.equal(apres.fin - avant.fin, 6_000);
  });

  it("la finale s'annonce, puis finit sur le podium, une fois le classement posé", () => {
    const courante = friseDe(sans, 6, "urnes", 4_000);
    const finale = friseDe(sans, 6, "urnes", 4_000, undefined, true);
    assert.equal(courante.annonce, null);
    assert.equal(courante.finDePartie, null);
    assert.equal(courante.tuiles, DEBUT_DES_TUILES_MS);
    assert.ok(finale.annonce && finale.annonce.a <= finale.tuiles, "l'annonce est partie quand les figures tombent");
    assert.ok(finale.tuiles > courante.tuiles);
    assert.ok(finale.finDePartie! > finale.stickerDuTableau, "le dernier autocollant de rang a le temps d'être vu");
    assert.equal(finale.fin, finale.finDePartie! + DUREE_DU_PODIUM_MS);
  });

  it("la fin de partie dure ce que dure le récap qu'elle joue", () => {
    // Le Récap en gros plan dure selon la partie : ses basculements, ses joueurs.
    const finale = friseDe(sans, 6, "arene", 4_000, undefined, true, 42_000);
    assert.equal(finale.fin, finale.finDePartie! + 42_000);
  });

  it("les autres ne coupent pas une question plus longue que le filet — ni le podium", () => {
    const finale = friseDe(sans, 8, "foule", 14_000, 12_000, true);
    assert.ok(finale.fin + PAUSE_APRES_LA_QUESTION_MS > REPLI_DU_REVEAL_MS, "le cas se présente");
    assert.ok(quandLesAutresAvancent(finale.fin) > finale.fin + PAUSE_APRES_LA_QUESTION_MS);
    // Une question courte garde le filet d'avant : un meneur parti ne fige pas l'écran plus longtemps.
    assert.equal(quandLesAutresAvancent(friseDe(sans, 2).fin), REPLI_DU_REVEAL_MS + 1_000);
  });

  it("plus de joueurs, plus de figures à faire tomber avant le verdict", () => {
    assert.ok(friseDe(sans, 8).verdict > friseDe(sans, 2).verdict);
  });

  it("la course au classement tient le temps qu'il lui faut : le reclassement et la fin l'attendent", () => {
    const courte = friseDe(sans, 6, "urnes");
    const longue = friseDe(sans, 6, "urnes", 6_000);
    assert.equal(longue.vagues, longue.tableau + 600);
    assert.equal(longue.reclassement, longue.vagues + 6_000);
    assert.equal(longue.fin - courte.fin, 6_000 - 800);
    assert.equal(friseDe(sans, 6, "urnes", 100).reclassement, courte.reclassement, "jamais plus court qu'avant");
  });
});

describe("la forme du projecteur selon la table", () => {
  const deuxVedettes = {
    vedettes: [
      { username: "a", sticker: { titre: "Éclair", sous: "", rarete: "commune" as const } },
      { username: "b", sticker: { titre: "Pari perdu", sous: "", rarete: "commune" as const } },
    ],
    surEnonce: null,
    troupeau: null,
  };

  it("l'Arène de deux à huit", () => {
    // Le face-à-face à deux est parti le 20 novembre 2026 : la maquette de
    // l'Arène allait de deux à huit joueurs.
    assert.deepEqual([2, 3, 4, 5, 6, 7, 8].map(formatDuProjecteur), ["arene", "arene", "arene", "arene", "arene", "arene", "arene"]);
  });

  it("dans l'Arène, les vedettes se collent une fois les figures remontées à leur siège", () => {
    const f = friseDe(deuxVedettes, 6, "arene");
    assert.equal(f.enPlace, f.verdict + VEDETTES_DE_L_ARENE_APRES_MS);
    assert.ok(f.enPlace! + 2 * VEDETTE_EN_PLACE_MS <= f.tableau, "les deux autocollants avant la course");
  });

  it("la foule garde sa scène des vedettes, et ses temps d'avant", () => {
    const f = friseDe(deuxVedettes, 8, "foule");
    assert.notEqual(f.vedettes, null);
    assert.equal(f.enPlace, null);
    assert.equal(f.tableau, f.vedettes! + 1_600 + 2 * 900);
    assert.equal(f.stickerDuTableau, f.tableau + 2_300);
    assert.equal(f.fin, f.tableau + 3_200);
  });

  it("à deux, trois ou quatre, les vedettes se collent sur place après le verdict, sans scène à elles", () => {
    for (const n of [2, 3, 4]) {
      const f = friseDe(deuxVedettes, n);
      assert.equal(f.vedettes, null, `${n} joueurs`);
      assert.ok(f.enPlace! > f.verdict && f.enPlace! + 900 < f.tableau, `${n} joueurs`);
    }
  });

  it("à cinq ou six, elles se collent sur leur ligne, une fois le tableau rangé", () => {
    const f = friseDe(deuxVedettes, 5, "urnes");
    assert.equal(f.vedettes, null);
    assert.ok(f.enPlace! > f.reclassement);
    assert.ok(f.stickerDuTableau >= f.enPlace! + 2 * 900 && f.fin > f.stickerDuTableau);
  });

  it("une petite table voit son projecteur raccourci : plus de scène des vedettes", () => {
    for (const n of [2, 4, 6]) {
      assert.ok(friseDe(deuxVedettes, n, "colonnes").fin < friseDe(deuxVedettes, n, "foule").fin, `${n} joueurs`);
    }
  });
});

describe("la première question au tableau", () => {
  it("se sait première : il n'y a pas de rang d'avant à afficher", () => {
    assert.equal(mouvementsDe(null, { a: 1 }, ["a"], "q").premiere, true);
    assert.equal(mouvementsDe({ a: 0 }, { a: 1 }, ["a"], "q").premiere, false);
  });
});
