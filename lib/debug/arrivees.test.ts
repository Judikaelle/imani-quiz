import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import type { DrizzleDb } from "@/lib/db/client";
import { etapeDArrivee } from "@/lib/db/schema";
import { useTestDb } from "@/lib/test-support/db";
import { analyserLeTunnel, chargerLeTunnel, type LigneDuTunnel, SOURCES_MONTREES } from "./arrivees";
import { periodeDemandee } from "./periode";

const maintenant = new Date("2026-12-17T15:30:00Z");
const p7 = periodeDemandee({}, maintenant); // du 11 au 17 décembre, à Paris
const t = (iso: string) => Date.parse(iso);

let db: DrizzleDb;
let cleanup: () => void;
before(async () => {
  ({ db, cleanup } = await useTestDb());
});
after(() => cleanup());

const ligne = (x: Partial<LigneDuTunnel> & Pick<LigneDuTunnel, "etape" | "n">): LigneDuTunnel => ({
  appareil: "mobile",
  source: "direct",
  langue: "fr",
  actuelle: true,
  ...x,
});

describe("le tunnel d'arrivée au tableau de bord", () => {
  it("compte chaque étape sur la période et celle d'avant, et répartit la période seule", () => {
    const tunnel = analyserLeTunnel(
      [
        ligne({ etape: "accueil", n: 3, source: "google" }),
        ligne({ etape: "accueil", n: 2, appareil: "ordinateur", langue: "en" }),
        ligne({ etape: "essai", n: 2, source: "google" }),
        ligne({ etape: "pseudo", n: 1, source: "invitation", appareil: "tablette" }),
        ligne({ etape: "fin", n: 1, source: "google" }),
        ligne({ etape: "accueil", n: 4, actuelle: false }),
      ],
      t("2026-12-10T00:00:00Z"),
    );
    assert.deepEqual(
      tunnel.etapes.map((e) => [e.etape, e.n, e.avant]),
      [["accueil", 5, 4], ["essai", 2, 0], ["pseudo", 1, 0], ["partie", 0, 0], ["fin", 1, 0]],
    );
    const [appareils, sources, langues] = tunnel.repartitions;
    assert.deepEqual(appareils.lignes, [
      { cle: "mobile", n: [3, 2, 0, 0, 1] },
      { cle: "ordinateur", n: [2, 0, 0, 0, 0] },
      { cle: "tablette", n: [0, 0, 1, 0, 0] },
    ]);
    assert.deepEqual(sources.lignes.map((l) => l.cle), ["google", "direct", "invitation"], "la plus grosse source d'abord");
    assert.deepEqual(langues.lignes.map((l) => [l.cle, l.n[0]]), [["fr", 3], ["en", 2]]);
  });

  it("garde l'ordre fixe des appareils et des langues, quels que soient les comptes", () => {
    const [appareils, , langues] = analyserLeTunnel([ligne({ etape: "accueil", n: 5, appareil: "tablette", langue: "en" }), ligne({ etape: "accueil", n: 1 })], null).repartitions;
    assert.deepEqual(appareils.lignes.map((l) => l.cle), ["mobile", "tablette"]);
    assert.deepEqual(langues.lignes.map((l) => l.cle), ["fr", "en"]);
  });

  it("regroupe les petites sources en « autres »", () => {
    const sources = Array.from({ length: SOURCES_MONTREES + 2 }, (_, i) => ligne({ etape: "accueil", n: 20 - i, source: `site${i}.fr` }));
    const { lignes } = analyserLeTunnel(sources, null).repartitions[1];
    assert.equal(lignes.length, SOURCES_MONTREES + 1);
    assert.deepEqual(lignes.at(-1), { cle: "2 autres", n: [(20 - SOURCES_MONTREES) + (20 - SOURCES_MONTREES - 1), 0, 0, 0, 0] });
  });

  it("lit la base dans la fenêtre de la période et de celle d'avant, rien au-delà", async () => {
    const a = (visiteur: string, etape: "accueil" | "pseudo", quand: string, source = "direct") =>
      ({ visiteur, etape, quandMs: t(quand), appareil: "mobile" as const, source, langue: "fr" });
    await db
      .insert(etapeDArrivee)
      .values([
        a("v1", "accueil", "2026-12-12T10:00:00Z", "google"),
        a("v1", "pseudo", "2026-12-12T10:05:00Z", "google"),
        a("v2", "accueil", "2026-12-16T10:00:00Z"),
        a("v3", "accueil", "2026-12-07T10:00:00Z"), // la semaine d'avant
        a("v4", "accueil", "2026-11-20T10:00:00Z"), // trop tôt pour l'une et l'autre
        a("v5", "accueil", "2026-12-17T16:00:00Z"), // après maintenant
      ])
      .run();
    const tunnel = await chargerLeTunnel(p7);
    assert.deepEqual(tunnel.etapes.slice(0, 3).map((e) => [e.etape, e.n, e.avant]), [["accueil", 2, 1], ["essai", 0, 0], ["pseudo", 1, 0]]);
    assert.equal(tunnel.depuis, t("2026-11-20T10:00:00Z"));
    assert.deepEqual(tunnel.repartitions[1].lignes.map((l) => l.cle), ["google", "direct"]);
  });

  it("dit qu'il n'a rien mesuré", async () => {
    await db.delete(etapeDArrivee).run();
    const tunnel = await chargerLeTunnel(p7);
    assert.equal(tunnel.depuis, null);
    assert.ok(tunnel.etapes.every((e) => e.n === 0 && e.avant === 0));
  });
});
