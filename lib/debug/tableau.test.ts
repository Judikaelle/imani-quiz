import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Retour } from "@/lib/retours/retours";
import type { QuestionSignalee } from "@/lib/signalements/queries";
import { composerLaFile, dateDeLivraison, dureeLisible, ecart, prochainPassage, quand, resume, taux, verdict } from "./tableau";

const t = (iso: string) => new Date(iso);

describe("les phrases du tableau de bord", () => {
  it("dit la prochaine purge à l'heure de Paris, été comme hiver", () => {
    assert.equal(prochainPassage("0 4 * * *", t("2026-12-14T10:00:00Z")), "demain à 5 h");
    // 23 h 30 en temps universel : déjà le 15 à Paris, et la purge de 4 h UTC tombe ce même jour.
    assert.equal(prochainPassage("0 4 * * *", t("2026-12-14T23:30:00Z")), "aujourd’hui à 5 h");
    assert.equal(prochainPassage("0 4 * * *", t("2027-07-01T10:00:00Z")), "demain à 6 h");
    // La veille du passage à l'heure d'été (28 mars 2027) : le lendemain matin est déjà à 6 h.
    assert.equal(prochainPassage("0 4 * * *", t("2027-03-27T12:00:00Z")), "demain à 6 h");
    assert.equal(prochainPassage("30 3 * * *", t("2026-12-14T03:00:00Z")), "aujourd’hui à 4 h 30");
    assert.equal(prochainPassage("0 4 * * 1", t("2026-12-14T03:00:00Z")), null);
  });

  it("date les choses comme on les dit", () => {
    const maintenant = t("2026-12-14T12:00:00Z");
    assert.equal(quand(t("2026-12-14T11:59:30Z"), maintenant), "à l’instant");
    assert.equal(quand(t("2026-12-14T11:48:00Z"), maintenant), "il y a 12 min");
    assert.equal(quand(t("2026-12-14T09:00:00Z"), maintenant), "il y a 3 h");
    assert.equal(quand(t("2026-12-14T05:12:00Z"), maintenant), "aujourd’hui à 6 h 12");
    assert.equal(quand(t("2026-12-13T21:41:00Z"), maintenant), "hier à 22 h 41");
    assert.equal(quand(t("2026-12-02T08:00:00Z"), maintenant), "le 2 déc. à 9 h");
    assert.equal(dateDeLivraison("2026-12-14", "23:10", maintenant), "aujourd’hui, 23 h 10");
    assert.equal(dateDeLivraison("2026-12-13", undefined, maintenant), "hier");
  });

  it("rend le verdict d'en-tête", () => {
    assert.equal(verdict({ jeu: true, questions: true }, 5), "Tout répond. 5 choses attendent.");
    assert.equal(verdict({ jeu: true, questions: true }, 1), "Tout répond. 1 chose attend.");
    assert.equal(verdict({ jeu: true, questions: true }, 0), "Tout répond. Rien n’attend.");
    assert.equal(verdict({ jeu: false, questions: true }, 0), "La base de jeu ne répond plus. Rien n’attend.");
    assert.equal(verdict({ jeu: true, questions: false }, 2), "La base de questions ne répond plus. 2 choses attendent.");
    assert.equal(verdict({ jeu: false, questions: false }, 0), "Aucune base ne répond. Rien n’attend.");
  });

  it("résume ce qui attend et ce qui a cassé", () => {
    assert.equal(resume({ signalements: 3, retours: 2, pannes: 1 }), "3 signalements et 2 retours à traiter, et 1 panne du serveur depuis 24 h.");
    assert.equal(resume({ signalements: 0, retours: 1, pannes: 0 }), "1 retour à traiter, et aucune panne du serveur depuis 24 h.");
    assert.equal(resume({ signalements: 0, retours: 0, pannes: 4 }), "Rien à traiter, et 4 pannes du serveur depuis 24 h.");
  });

  it("compare une semaine à l'autre", () => {
    assert.deepEqual(ecart(138, 100), { texte: "+38 %", baisse: false });
    assert.deepEqual(ecart(88, 100), { texte: "−12 %", baisse: true });
    assert.deepEqual(ecart(100, 100), { texte: "stable", baisse: false });
    // Un pourcentage sur zéro ne veut rien dire : ce qui part de rien est « nouveau ».
    assert.deepEqual(ecart(12, 0), { texte: "nouveau", baisse: false });
    assert.equal(ecart(0, 0), null);
  });

  it("écrit une durée et un taux", () => {
    assert.deepEqual([45, 250, 300, 754, 3900].map(dureeLisible), ["45 s", "4 min 10 s", "5 min", "13 min", "1 h 05"]);
    assert.deepEqual([taux(3, 8), taux(1, 400), taux(0, 5), taux(2, 0)], ["38 %", "< 1 %", "0 %", "—"]);
  });

  it("mêle signalements et retours dans une file, le plus récent en tête", () => {
    const maintenant = t("2026-12-14T12:00:00Z");
    const report = (id: number, username: string, quand: string) => ({ id, username, mode: "multi", raison: `raison ${id}`, createdAt: t(quand) });
    const questions: QuestionSignalee[] = [
      {
        questionId: "cg-x",
        enonce: "Capitale de l'Australie ?",
        reponse: "Canberra",
        traitee: false,
        signalements: [report(1, "demo:Sami|a", "2026-12-14T09:00:00Z"), report(2, "demo:Léa|b", "2026-12-14T11:48:00Z"), report(3, "tony", "2026-12-14T10:00:00Z")],
      },
    ];
    const retour = (id: number, quand: string) =>
      ({ id, pseudo: `P${id}`, username: null, message: "Coucou", page: "/royale/x", langue: "fr", version: "1.4.1", traiteLe: null, createdAt: t(quand) }) as Retour;
    const file = composerLaFile(questions, [retour(7, "2026-12-14T11:00:00Z"), retour(8, "2026-12-14T11:55:00Z")], maintenant);
    assert.deepEqual(
      file.map((e) => e.cle),
      ["r-8", "s-cg-x", "r-7"],
    );
    const s = file[1];
    assert.ok(s.genre === "signalement");
    assert.equal(s.meta, "Léa, il y a 12 min, en Multijoueur — 2 autres signalements sur cette question");
    assert.deepEqual(s.reports.map((r) => r.id), [2, 3, 1]);
    assert.equal(file[0].meta, "il y a 5 min · depuis /royale/x · sans session · fr · v1.4.1");
  });
});
