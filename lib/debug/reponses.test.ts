import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { sql } from "drizzle-orm";
import { getDuelDb } from "@/lib/duel/db";
import { seedThemes, useTestDb } from "@/lib/test-support/db";
import { chargerLesReponses, classerLesQuestions, MIN_REPONSES } from "./reponses";

describe("le classement des questions", () => {
  it("met les plus ratées d'abord, puis les mieux réussies parmi les autres", () => {
    const q = (id: string, n: number, justes: number) => ({ id, n, justes });
    const { ratees, reussies } = classerLesQuestions([q("a", 10, 9), q("b", 10, 1), q("c", 20, 2), q("d", 5, 5)], 3);
    // À taux égal (10 %), la plus jouée d'abord.
    assert.deepEqual(
      ratees.map((x) => x.id),
      ["c", "b", "a"],
    );
    // Une question déjà parmi les ratées n'est pas aussi parmi les réussies.
    assert.deepEqual(
      reussies.map((x) => x.id),
      ["d"],
    );
  });
});

describe("les réponses de la période", () => {
  let cleanup: () => void;
  before(async () => {
    ({ cleanup } = await useTestDb());
    await seedThemes([
      { slug: "cg-rep", name: "Rép", questions: 2 },
      { slug: "cg-muet", name: "Muet", questions: 3 },
    ]);
  });
  after(() => cleanup());

  it("compte les réponses des personnes, pas des bots, et dit ce que vaut chaque mise", async () => {
    const db = getDuelDb();
    await db.run(sql`insert into solo_session (id, username, question_ids) values ('rep-s', 'demo:Lea|rep1', '[]')`);
    await db.run(sql`insert into solo_session (id, username, question_ids, debug) values ('rep-debug', 'pierre', '[]', 1)`);
    await db.run(sql`insert into partie (id, code, host_username, question_ids, status) values ('rep-p', 'REPP', 'demo:Noe|rep2', '[]', 'finished')`);
    // cg-rep-q0 : cinq réponses humaines, une juste. Les bots, eux, ont tout bon — et ne comptent pas.
    for (let k = 0; k < MIN_REPONSES; k++) {
      await db.run(
        sql`insert into partie_reponse (partie_id, username, question_id, correct, confidence, answered_at_ms) values ('rep-p', ${`demo:P${k}|x`}, 'cg-rep-q0', ${k === 0 ? 1 : 0}, 'certain', 0)`,
      );
      await db.run(sql`insert into partie_reponse (partie_id, username, question_id, correct, answered_at_ms) values ('rep-p', ${`bot:bip:${k + 1}`}, 'cg-rep-q0', 1, 0)`);
    }
    // cg-rep-q1 : quatre réponses, sous le seuil — la séance de debug ne compte pas.
    for (let k = 0; k < MIN_REPONSES - 2; k++) {
      await db.run(sql`insert into partie_reponse (partie_id, username, question_id, correct, confidence, answered_at_ms) values ('rep-p', ${`demo:P${k}|x`}, 'cg-rep-q1', 1, 'low', 0)`);
    }
    await db.run(sql`insert into solo_answer (solo_session_id, question_id, correct, answered_at_ms) values ('rep-debug', 'cg-rep-q1', 1, 0)`);
    await db.run(sql`insert into solo_answer (solo_session_id, question_id, correct, answered_at_ms) values ('rep-s', 'cg-rep-q1', 0, 0)`);
    await db.run(sql`insert into question_signalement (username, question_id, mode, partie_id, raison) values ('demo:Lea|rep1', 'cg-rep-q1', 'solo', 'rep-s', 'ambiguë')`);
    await db.run(sql`insert into question_signalement (username, question_id, mode, partie_id) values ('demo:Noe|rep2', 'cg-rep-q1', 'multi', 'rep-p')`);

    const now = Date.now();
    const r = await chargerLesReponses({ debut: now - 3_600_000, fin: now + 60_000 });
    assert.equal(r.total, 9);
    assert.equal(r.qualifiees, 1);
    assert.deepEqual(
      r.ratees.map((q) => [q.id, q.n, q.justes, q.enonce]),
      [["cg-rep-q0", 5, 1, "Rép — question 0 ?"]],
    );
    assert.deepEqual(r.reussies, []);
    assert.deepEqual(r.signalees, [{ id: "cg-rep-q1", enonce: "Rép — question 1 ?", n: 2, avecRaison: 1 }]);
    assert.deepEqual(r.certitudes, [
      { certitude: null, n: 1, justes: 0 },
      { certitude: "low", n: 3, justes: 3 },
      { certitude: "certain", n: 5, justes: 1 },
    ]);

    // Une partie de trois questions, quittée à la deuxième ; un salon jamais lancé ; la séance et celle de debug.
    await db.run(sql`update partie set question_ids = '["cg-rep-q0","cg-rep-q1","cg-muet-q0"]', current_index = 1 where id = 'rep-p'`);
    await db.run(sql`insert into partie (id, code, host_username, question_ids, status) values ('rep-salon', 'REPS', 'pierre', '["cg-muet-q1"]', 'waiting')`);
    await db.run(sql`update solo_session set question_ids = '["cg-rep-q1"]' where id in ('rep-s', 'rep-debug')`);
    assert.deepEqual((await chargerLesReponses({ debut: now - 3_600_000, fin: now + 60_000 })).matieres, [
      { slug: "cg-rep", nom: "Rép", corpus: 2, tirages: 3, n: 9, justes: 4 },
      { slug: "cg-muet", nom: "Muet", corpus: 3, tirages: 0, n: 0, justes: 0 },
    ]);

    const avant = await chargerLesReponses({ debut: now - 7_200_000, fin: now - 3_600_000 });
    assert.deepEqual([avant.total, avant.signalees.length], [0, 0]);
  });
});
