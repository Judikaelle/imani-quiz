import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  indexDuSeau,
  JOURS_MAX,
  jourEtHeureAParis,
  libelleDePeriode,
  minuitAParis,
  parametresDePeriode,
  periodeDemandee,
  periodePrecedente,
  seaux,
} from "./periode";

const maintenant = new Date("2026-12-17T15:30:00Z"); // 16 h 30 à Paris
const iso = (ms: number) => new Date(ms).toISOString();

describe("la période du tableau de bord", () => {
  it("compte minuit à Paris, l'hiver comme l'été", () => {
    assert.equal(iso(minuitAParis("2026-12-17")), "2026-12-16T23:00:00.000Z");
    assert.equal(iso(minuitAParis("2026-07-01")), "2026-06-30T22:00:00.000Z");
    // Le jour du passage à l'heure d'été : minuit est encore à l'heure d'hiver.
    assert.equal(iso(minuitAParis("2026-03-29")), "2026-03-28T23:00:00.000Z");
  });

  it("retombe sur 7 jours de Paris, aujourd'hui compris, pour toute valeur inconnue", () => {
    for (const params of [{}, { periode: "1an" }, { du: "2026-12-40", au: "2026-12-12" }, { du: "2026-12-12", au: "2026-12-01" }]) {
      const p = periodeDemandee(params, maintenant);
      assert.equal(p.cle, "7j", JSON.stringify(params));
      assert.deepEqual([p.du, p.au, iso(p.debut), p.fin], ["2026-12-11", "2026-12-17", "2026-12-10T23:00:00.000Z", maintenant.getTime()]);
    }
  });

  it("donne 24 heures glissantes, à l'heure, et la période d'avant de même durée", () => {
    const p = periodeDemandee({ periode: "24h" }, maintenant);
    assert.equal(p.pas, "heure");
    assert.equal(p.fin - p.debut, 86_400_000);
    assert.deepEqual(periodePrecedente(p), { debut: p.debut - 86_400_000, fin: p.debut });
    const s = seaux(p);
    assert.equal(s.length, 25); // l'heure entamée d'il y a 24 h, et celle en cours
    assert.equal(s.at(-1)!.libelle, "16 h");
    assert.equal(indexDuSeau(s, maintenant.getTime()), 24);
    assert.equal(indexDuSeau(s, p.debut - 3_600_000), -1);
  });

  it("part du jour de l'ouverture", () => {
    const p = periodeDemandee({ periode: "ouverture" }, maintenant);
    assert.equal(p.du, "2026-12-11");
    assert.equal(libelleDePeriode(p), "depuis l’ouverture, le 11 déc.");
    assert.deepEqual(parametresDePeriode(p), { periode: "ouverture" });
    assert.deepEqual(parametresDePeriode(periodeDemandee({}, maintenant)), {});
  });

  it("prend deux dates, ramène l'avenir à aujourd'hui, et rapproche un intervalle trop long", () => {
    const p = periodeDemandee({ du: "2026-12-01", au: "2027-01-05" }, maintenant);
    assert.deepEqual([p.cle, p.du, p.au, p.pas], ["dates", "2026-12-01", "2026-12-17", "jour"]);
    assert.equal(p.fin, maintenant.getTime());
    assert.equal(seaux(p).length, 17);
    assert.equal(libelleDePeriode(p), "du 1 déc. au 17 déc.");

    const passe = periodeDemandee({ du: "2026-12-12", au: "2026-12-12" }, maintenant);
    assert.equal(passe.pas, "heure");
    assert.equal(iso(passe.fin), "2026-12-12T23:00:00.000Z");
    assert.equal(seaux(passe).length, 24);

    const long = periodeDemandee({ du: "2025-01-01", au: "2026-12-17" }, maintenant);
    assert.equal(seaux(long).length, JOURS_MAX);
  });

  it("dit le jour de la semaine et l'heure à Paris", () => {
    // Le jeudi 17 décembre 2026 à 16 h 30, à Paris.
    assert.deepEqual(jourEtHeureAParis(maintenant.getTime()), { jour: 3, heure: 16 });
    // Minuit et demie le vendredi à Paris, encore jeudi en temps universel.
    assert.deepEqual(jourEtHeureAParis(Date.parse("2026-12-17T23:30:00Z")), { jour: 4, heure: 0 });
  });
});
