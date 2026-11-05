import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { eq } from "drizzle-orm";
import type { DrizzleDb } from "@/lib/db/client";
import { partie } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { poserPartie } from "@/lib/test-support/parties";
import { creerPartieMatch } from "./match";
import { rejoindreAuCode, tableDuCode } from "./rejoindre";

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

/** Un salon qui attend, sous un code choisi : posé, puis rouvert. */
async function salonEnAttente(code: string, mode: "classique" | "royale") {
  const id = await poserPartie(db, { joueurs: [{ username: "hote-r" }], questionIds: [], reponses: [], mode });
  await db.update(partie).set({ code, status: "waiting" }).where(eq(partie.id, id)).run();
  return id;
}

describe("rejoindre au code", () => {
  it("mène au match de Playoffs, d'où que le code soit tapé", async () => {
    // Depuis la royale, ou le Multijoueur réglé sur Rapide, le code d'un
    // match répondait « introuvable » : il n'était cherché que dans `partie`.
    // Entre comptes de démonstration, comme lib/multi/match.test.ts : leurs
    // matchs ne tirent rien du corpus, que ce fichier ne sème pas.
    const { id, code } = await creerPartieMatch("demo:Hote|rej001", { maxRounds: 3, roundQuestions: 3 });
    assert.deepEqual(await rejoindreAuCode(code, "demo:Invite|rej002"), { ou: `/multi/match/${id}` });
  });

  it("mène une royale à son écran, et une partie rapide au sien", async () => {
    const royale = await salonEnAttente("ROYA1", "royale");
    const rapide = await salonEnAttente("RAPI1", "classique");
    assert.deepEqual(await rejoindreAuCode("roya1", "invite-r"), { ou: `/royale/${royale}` });
    assert.deepEqual(await rejoindreAuCode("RAPI1", "invite-r"), { ou: `/multi/${rapide}` });
  });

  it("dit introuvable un code qui n'existe nulle part", async () => {
    assert.deepEqual(await rejoindreAuCode("ZZZZZ", "invite-r"), { error: "not_found" });
  });
});

describe("un code présent dans les deux tables", () => {
  const t = (status: string, ms: number) => ({ status, createdAt: new Date(ms) });

  it("va à celle qui attend encore", () => {
    assert.equal(tableDuCode(t("finished", 2_000), t("waiting", 1_000)), "match");
    assert.equal(tableDuCode(t("waiting", 1_000), t("playing", 2_000)), "partie");
  });

  it("à égalité, va à la plus récente", () => {
    assert.equal(tableDuCode(t("waiting", 1_000), t("waiting", 2_000)), "match");
    assert.equal(tableDuCode(t("finished", 3_000), t("finished", 2_000)), "partie");
  });
});
