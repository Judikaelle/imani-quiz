import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { config as configDuProxy } from "@/proxy";
import { refusDuServeur, ROUTE_DE_LA_COPIE } from "./serveur-des-parcours";

/**
 * Les parcours ne jouent que contre le serveur de leur copie de travail.
 *
 * Voir lib/depot/serveur-des-parcours.ts : hors de la porte, un serveur déjà
 * levé sur le port est réutilisé, et ce port est celui de toutes les copies de
 * la machine. Le 1er novembre 2026, des parcours lancés dans un worktree ont
 * joué le code de la copie principale sans que rien ne le dise.
 */
const RACINE = join(import.meta.dirname, "..", "..");
const ADRESSE = "http://127.0.0.1:3210";
const ICI = "/Users/pierre/Developer/tricky-quiz/.claude/worktrees/angry-cerf-6acaea";
const AILLEURS = "/Users/pierre/Developer/tricky-quiz";

describe("le serveur des parcours", () => {
  it("est accepté quand il vient de cette copie de travail", () => {
    assert.equal(refusDuServeur(ADRESSE, ICI, { statut: 200, copie: ICI }), null);
  });

  it("est refusé quand il vient d'une autre, qui est nommée", () => {
    const refus = refusDuServeur(ADRESSE, ICI, { statut: 200, copie: AILLEURS });
    assert.ok(refus, "les parcours joueraient le code d'une autre copie de travail");
    assert.match(refus, /autre copie de travail/);
    assert.ok(refus.includes(AILLEURS), "le refus ne dit pas de quelle copie vient le serveur");
    assert.ok(refus.includes(ICI), "le refus ne dit pas d'où partent les parcours");
  });

  it("est refusé quand il ne sait pas dire d'où il vient", () => {
    // Un serveur d'avant la garde, ou levé à la main sans E2E_COPIE : la route
    // n'existe pas pour lui, ou il rend une page à la place.
    for (const releve of [
      { statut: 404, copie: null },
      { statut: 200, copie: null },
    ]) {
      const refus = refusDuServeur(ADRESSE, ICI, releve);
      assert.ok(refus, `un serveur muet (${releve.statut}) est accepté`);
      assert.match(refus, /ne dit pas de quelle copie/);
    }
  });

  it("est refusé quand il ne répond pas", () => {
    assert.match(refusDuServeur(ADRESSE, ICI, { statut: null, copie: null }) ?? "", /ne répond pas/);
  });

  it("montre la connexion quand le serveur y renvoie, sans l'accuser", () => {
    // Un code d'avant la garde renvoie vers /login lui aussi — c'est le cas
    // le plus courant. Sous la porte, en revanche, c'est la route qui a reculé.
    const refus = refusDuServeur(ADRESSE, ICI, { statut: 307, copie: null }) ?? "";
    assert.match(refus, /d'avant cette garde/);
    assert.match(refus, /proxy\.ts/);
  });

  it("dit comment trouver le serveur à arrêter, sur son port", () => {
    const refus = refusDuServeur("http://127.0.0.1:3211", ICI, { statut: 200, copie: AILLEURS }) ?? "";
    assert.ok(refus.includes("lsof -nP -iTCP:3211 -sTCP:LISTEN"), refus);
  });
});

describe("la garde du serveur des parcours", () => {
  it("est la préparation globale des parcours", () => {
    // Retirée, rien ne rougit : un parcours réutiliserait de nouveau le
    // serveur d'une autre copie, en silence.
    const config = readFileSync(join(RACINE, "playwright.config.ts"), "utf8");
    assert.match(config, /globalSetup:\s*"\.\/e2e\/garde-du-serveur\.ts"/, "la garde n'est plus branchée");
    assert.ok(existsSync(join(RACINE, "e2e", "garde-du-serveur.ts")), "la garde a disparu");
  });

  it("donne sa copie de travail au serveur qu'elle interroge", () => {
    // Sans elle, le serveur des parcours serait muet, et tous seraient refusés.
    const env = readFileSync(join(RACINE, "e2e", "env.ts"), "utf8");
    assert.match(env, /E2E_COPIE:\s*COPIE_DES_PARCOURS/, "E2E_ENV ne porte plus la copie de travail");
  });

  it("interroge une route qui existe, hors de la connexion", () => {
    assert.ok(existsSync(join(RACINE, "app", ...ROUTE_DE_LA_COPIE.split("/").filter(Boolean), "route.ts")));
    const garde = new RegExp(`^${configDuProxy.matcher[0]}$`);
    assert.equal(garde.test(ROUTE_DE_LA_COPIE), false, "la route est derrière la connexion");
    // `/api/musique` ne vérifie pas la session elle-même : elle doit rester derrière le proxy.
    assert.equal(garde.test("/api/musique"), true, "l'exception a ouvert les autres routes");
  });
});
