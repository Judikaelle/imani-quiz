import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { useTestDb } from "@/lib/test-support/db";
import { ERREURS_GARDEES, enregistrerErreur, listerErreurs, origineDe, pannesDuServeur } from "./journal";

/**
 * Le journal des erreurs face à un navigateur qui en envoie trop.
 *
 * Les rapports des navigateurs et les pannes du serveur partageaient les
 * trois cents lignes gardées : une session de démonstration qui envoyait
 * trois cents rapports chassait les vraies pannes, et leur « réf. » avec
 * (audit du 1er décembre 2026 ; décision de Pierre le 2 décembre : séparer).
 */
let cleanup: () => void;
before(async () => {
  ({ cleanup } = await useTestDb());
});
after(() => cleanup());

describe("le journal des erreurs", () => {
  it("garde une panne du serveur quand les navigateurs en envoient des centaines", async () => {
    await enregistrerErreur({ username: "pierre", ou: "serveur · GET /multi/x", message: "la vraie panne", digest: "ref-1" });
    for (let k = 0; k < ERREURS_GARDEES + 20; k++) {
      await enregistrerErreur({ username: "demo:Bruit|aaa000", ou: "salle de duel", message: `bruit ${k}` });
    }
    const tout = await listerErreurs(ERREURS_GARDEES * 3);
    assert.ok(tout.some((e) => e.message === "la vraie panne"), "la panne du serveur a été chassée par les rapports des navigateurs");
    assert.ok(tout.filter((e) => origineDe(e.ou) === "navigateur").length <= ERREURS_GARDEES);
  });

  it("compte les pannes du serveur des dernières 24 heures, sans les rapports des navigateurs", async () => {
    await enregistrerErreur({ username: "pierre", ou: "serveur · GET /royale/[id]", message: "la dernière", digest: "ref-2" });
    const p = await pannesDuServeur();
    assert.equal(p.n, 2);
    assert.equal(p.derniere?.message, "la dernière");
    assert.deepEqual(await pannesDuServeur(new Date(Date.now() + 2 * 86_400_000)), { n: 0, derniere: null });
  });

  it("ne laisse pas un rapport de navigateur se faire passer pour une panne du serveur", () => {
    assert.equal(origineDe("serveur · GET /"), "serveur");
    assert.equal(origineDe("salle de duel"), "navigateur");
  });
});
