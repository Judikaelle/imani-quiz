import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { DrizzleDb } from "@/lib/db/client";
import { and, eq } from "drizzle-orm";
import { albumPartie, autocollantGagne, duelAnswer, duelSession, partie, partieReponse } from "@/lib/db/schema";
import { getDuelBilan } from "@/lib/duel/bilan";
import { getDuelCalibration, listDuelMistakes } from "@/lib/duel/history";
import { lireRetenues } from "@/lib/solo/retenues";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { poserMatch, poserPartie } from "@/lib/test-support/parties";
import { lireAutocollantsGagnes } from "@/lib/album/lire";
import { reponsesDe } from "./reponses";
import { listerLePalmares, listerResultats, palmaresDe, type Resultat } from "./resultats";

/**
 * Les parties à plusieurs comptent, partout où l'on parle de soi.
 *
 * Statistiques, « Mes erreurs », la calibration et « Ce que tu retiens » ne
 * lisaient que le duel et l'entraînement. Le duel est sorti du menu : dix
 * parties de Multijoueur et trois Battle Royale y donnaient « Aucun duel
 * terminé pour l'instant », et quarante mauvaises réponses n'apparaissaient
 * nulle part.
 */
const THEME = "cg-tous";
const Q = (i: number) => `${THEME}-q${i}`;

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
  await seedThemes([{ slug: THEME, name: "Tous modes", questions: 8 }]);
});
after(() => cleanup());

/** Une partie à plusieurs, finie par défaut, sur le thème du fichier. */
const partieJouee = (options: Omit<Parameters<typeof poserPartie>[1], "theme">) => poserPartie(db, { ...options, theme: THEME });

describe("les réponses d'une personne", () => {
  it("comptent celles des parties à plusieurs terminées, pas celles en cours", async () => {
    // En cours, le verdict n'est montré qu'au projecteur : « Mes erreurs »,
    // ouvert dans un autre onglet, l'aurait donné pendant le jeu.
    const moi = "lecteur-1";
    await partieJouee({
      joueurs: [{ username: moi }, { username: "autre-1" }],
      questionIds: [Q(0), Q(1)],
      reponses: [
        { username: moi, questionId: Q(0), correct: false },
        { username: "autre-1", questionId: Q(0), correct: true },
      ],
    });
    await partieJouee({
      status: "playing",
      joueurs: [{ username: moi }, { username: "autre-1" }],
      questionIds: [Q(2)],
      reponses: [{ username: moi, questionId: Q(2), correct: false }],
    });
    const lues = await reponsesDe(db, moi);
    assert.deepEqual(
      lues.map((r) => [r.questionId, r.correct]),
      [[Q(0), false]],
    );
  });
});

describe("Mes erreurs, la calibration et ce qu'on retient", () => {
  const moi = "lecteur-2";
  before(async () => {
    await partieJouee({
      joueurs: [{ username: moi }, { username: "autre-2" }, { username: "autre-3" }],
      questionIds: [Q(3), Q(4)],
      reponses: [
        { username: moi, questionId: Q(3), correct: false, confidence: "certain" },
        { username: moi, questionId: Q(4), correct: true, confidence: "certain" },
        { username: "autre-2", questionId: Q(3), correct: true },
      ],
    });
  });

  it("Mes erreurs montre une erreur faite en partie à plusieurs", async () => {
    const erreurs = await listDuelMistakes(moi);
    assert.deepEqual(
      erreurs.map((e) => [e.questionId, e.confidence]),
      [[Q(3), "certain"]],
    );
  });

  it("la calibration compte les annonces faites à plusieurs", async () => {
    const certain = (await getDuelCalibration(moi)).find((b) => b.confidence === "certain");
    assert.deepEqual([certain?.total, certain?.correct], [2, 1]);
  });

  it("ce qu'on retient compte les questions vues à plusieurs", async () => {
    const retenues = await lireRetenues(moi);
    assert.deepEqual([retenues.vues, retenues.resistent, retenues.sues], [2, 1, 1]);
  });

  it("le rendement par question compte les parties classiques", async () => {
    const bilan = await getDuelBilan(moi);
    assert.equal(bilan.questions, 2);
  });

  it("le rendement par question compte aussi les manches de Playoffs", async () => {
    // Elles en étaient écartées avec leur match, alors que le palmarès, Mes
    // erreurs et la calibration les comptaient (30 octobre 2026).
    const joueur = "lecteur-9";
    await poserMatch(db, {
      joueurs: [joueur, "autre-9"],
      theme: THEME,
      manches: [
        { gagnant: joueur, questionId: Q(2) },
        { gagnant: "autre-9", questionId: Q(3) },
        { gagnant: joueur, questionId: Q(4) },
      ],
    });
    const bilan = await getDuelBilan(joueur);
    assert.equal(bilan.questions, 3);
    // Le palmarès, lui, ne voit que le match.
    assert.deepEqual(
      (await listerResultats(joueur)).map((r) => r.genre),
      [],
    );
  });
});

describe("les résultats", () => {
  it("une partie à plusieurs se gagne au premier rang", async () => {
    const moi = "lecteur-3";
    await partieJouee({
      joueurs: [{ username: moi }, { username: "autre-4" }],
      questionIds: [Q(5)],
      reponses: [
        { username: moi, questionId: Q(5), correct: true, confidence: "high" },
        { username: "autre-4", questionId: Q(5), correct: false },
      ],
    });
    const [r] = await listerResultats(moi);
    assert.deepEqual([r.genre, r.issue, r.bilan], ["partie", "victoire", { code: "rang", rang: 1, sur: 2 }]);
  });

  it("une royale se gagne debout, et se perd tombé", async () => {
    const debout = "lecteur-4";
    const tombe = "lecteur-5";
    await partieJouee({
      mode: "royale",
      joueurs: [
        { username: debout, vies: 2 },
        { username: tombe, vies: 0, elimineAuTour: 1 },
      ],
      questionIds: [Q(6), Q(7)],
      reponses: [],
    });
    const [gagne] = await listerResultats(debout);
    const [perdu] = await listerResultats(tombe);
    assert.deepEqual([gagne.genre, gagne.issue], ["royale", "victoire"]);
    assert.deepEqual([perdu.issue, perdu.bilan], ["defaite", { code: "rang", rang: 2, sur: 2 }]);
  });
});

describe("les anciens duels", () => {
  it("restent comptés, sans lien : leur écran est parti avec eux", async () => {
    // Le duel est retiré depuis le 4 octobre 2026 ; ses parties restent en
    // base, et dans les statistiques de qui les a jouées. Leur ligne menait à
    // /duel/<id>, qui n'existe plus.
    const moi = "lecteur-6";
    await db
      .insert(duelSession)
      .values({ id: "duel-ancien", code: "ANCIEN", hostUsername: moi, guestUsername: "autre-6", questionIds: [Q(0)], status: "finished", theme: THEME })
      .run();
    await db
      .insert(duelAnswer)
      .values({ duelSessionId: "duel-ancien", username: moi, questionId: Q(0), correct: true, choice: "A", answeredAtMs: 900, stakedAtMs: 1_000, confidence: "high" })
      .run();
    const [r] = await listerResultats(moi);
    assert.deepEqual([r.genre, r.issue, r.lien], ["duel", "victoire", null]);
  });
});

describe("le palmarès", () => {
  it("compte un match de Playoffs comme une partie, pas ses manches une à une", async () => {
    // Le palmarès les ignorait : leurs manches sont écartées des parties
    // jouées, et le match lui-même n'était pas lu (30 octobre 2026).
    const gagnant = "lecteur-7";
    const perdant = "lecteur-8";
    await poserMatch(db, {
      joueurs: [gagnant, perdant],
      theme: THEME,
      manches: [
        { gagnant, questionId: Q(0) },
        { gagnant, questionId: Q(1) },
      ],
    });
    const [lu] = await listerLePalmares(gagnant);
    assert.deepEqual([lu.genre, lu.bilan], ["playoffs", { code: "score", moi: 2, autre: 0 }]);
    const pourLeGagnant = palmaresDe(await listerLePalmares(gagnant));
    const pourLePerdant = palmaresDe(await listerLePalmares(perdant));
    assert.deepEqual([pourLeGagnant.victoires, pourLeGagnant.defaites], [1, 0]);
    assert.deepEqual([pourLePerdant.victoires, pourLePerdant.defaites], [0, 1]);
    assert.deepEqual(pourLeGagnant.parTheme, [{ theme: THEME, victoires: 1, defaites: 0, nuls: 0 }]);
  });

  const r = (issue: Resultat["issue"], i: number): Resultat => ({
    id: `r${i}`,
    genre: "partie",
    quand: new Date(10_000 - i),
    theme: null,
    issue,
    contre: { code: "multi", joueurs: 2 },
    bilan: { code: "rang", rang: 1, sur: 2 },
    lien: "",
  });

  it("arrête la série en cours au premier résultat qui la casse", () => {
    // La plus récente en tête : V, D, V. La série en cours est d'une
    // victoire ; elle en comptait deux, la plus ancienne comprise.
    const p = palmaresDe([r("victoire", 0), r("defaite", 1), r("victoire", 2)]);
    assert.deepEqual(p.serieEnCours, { issue: "victoire", longueur: 1 });
  });

  it("compte les issues, la meilleure série et les matières", () => {
    const p = palmaresDe([r("victoire", 0), r("victoire", 1), r("nul", 2), r("defaite", 3), r("victoire", 4)]);
    assert.deepEqual([p.victoires, p.defaites, p.nuls, p.meilleureSerie], [3, 1, 1, 2]);
    assert.deepEqual(p.parTheme, [{ theme: "culture-generale", victoires: 3, defaites: 1, nuls: 1 }]);
  });
});

describe("l'album", () => {
  it("rejoue chaque partie finie pour y trouver les autocollants qu'elle a donnés", async () => {
    // Trois à table, une seule bonne réponse : « Envers et contre tous » —
    // et les deux autres, sur la même erreur, font un troupeau.
    const moi = "lecteur-10";
    await partieJouee({
      joueurs: [{ username: moi }, { username: "autre-10" }, { username: "autre-11" }],
      questionIds: [Q(5)],
      reponses: [
        { username: moi, questionId: Q(5), correct: true },
        { username: "autre-10", questionId: Q(5), correct: false },
        { username: "autre-11", questionId: Q(5), correct: false },
      ],
    });
    // Une royale n'a pas de projecteur : elle ne donne rien.
    await partieJouee({ mode: "royale", joueurs: [{ username: moi }, { username: "autre-12" }], questionIds: [Q(6)], reponses: [] });
    const miens = await lireAutocollantsGagnes(moi);
    assert.deepEqual(
      miens.map((g) => g.titre),
      ["Envers et contre tous"],
    );
    assert.deepEqual(
      (await lireAutocollantsGagnes("autre-10")).map((g) => g.titre),
      ["Le troupeau"],
    );
  });

  // Trois à table, une seule bonne réponse : de quoi donner un autocollant
  // à chacun, et dire lequel.
  const seulATrouver = (moi: string, autres: [string, string], questionId: string, status?: "playing") =>
    partieJouee({
      status,
      joueurs: [{ username: moi }, { username: autres[0] }, { username: autres[1] }],
      questionIds: [questionId],
      reponses: [
        { username: moi, questionId, correct: true },
        { username: autres[0], questionId, correct: false },
        { username: autres[1], questionId, correct: false },
      ],
    });

  it("enregistre ce qu'une partie a donné, et ne la rejoue plus", async () => {
    // Pierre, le 31 octobre 2026 : l'album recalculait toute l'histoire à
    // chaque ouverture. Une réponse réécrite après coup le prouve : relue,
    // la partie donnerait autre chose.
    const moi = "lecteur-20";
    const id = await seulATrouver(moi, ["autre-20", "autre-21"], Q(5));
    assert.deepEqual((await lireAutocollantsGagnes(moi)).map((g) => g.titre), ["Envers et contre tous"]);
    await db.update(partieReponse).set({ correct: false }).where(and(eq(partieReponse.partieId, id), eq(partieReponse.username, moi))).run();
    assert.deepEqual((await lireAutocollantsGagnes(moi)).map((g) => g.titre), ["Envers et contre tous"]);
    const lignes = await db.select().from(autocollantGagne).where(eq(autocollantGagne.username, moi)).all();
    assert.deepEqual(
      lignes.map((l) => [l.partieId, l.rang, l.titre]),
      [[id, 0, "Envers et contre tous"]],
    );
  });

  it("ne compte une partie qu'une fois finie", async () => {
    // Comptée en cours de route, elle serait marquée avec ce qu'elle avait
    // donné jusque-là — et ne se rejouerait jamais plus.
    const moi = "lecteur-30";
    const id = await seulATrouver(moi, ["autre-30", "autre-31"], Q(5), "playing");
    assert.deepEqual(await lireAutocollantsGagnes(moi), []);
    await db.update(partie).set({ status: "finished" }).where(eq(partie.id, id)).run();
    assert.deepEqual((await lireAutocollantsGagnes(moi)).map((g) => g.titre), ["Envers et contre tous"]);
  });

  it("marque une partie qui n'a rien donné, pour ne pas la rejouer à chaque ouverture", async () => {
    const moi = "lecteur-40";
    const id = await partieJouee({ joueurs: [{ username: moi }, { username: "autre-40" }], questionIds: [Q(5)], reponses: [] });
    assert.deepEqual(await lireAutocollantsGagnes(moi), []);
    const marques = await db.select().from(albumPartie).where(eq(albumPartie.username, moi)).all();
    assert.deepEqual(
      marques.map((m) => m.partieId),
      [id],
    );
  });

  it("deux lectures qui se croisent n'écrivent la partie qu'une fois", async () => {
    // L'onglet Album et l'écran de fin, ouverts ensemble : les deux trouvent
    // la partie à compter, et les deux l'écrivent.
    const moi = "lecteur-50";
    await seulATrouver(moi, ["autre-50", "autre-51"], Q(5));
    const [a, b] = await Promise.all([lireAutocollantsGagnes(moi), lireAutocollantsGagnes(moi)]);
    assert.deepEqual([a.length, b.length], [1, 1]);
    assert.equal((await db.select().from(autocollantGagne).where(eq(autocollantGagne.username, moi)).all()).length, 1);
  });
});
