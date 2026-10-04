import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Les parcours migrent-ils leur base avant de jouer ?
 *
 * Les migrations de ce dépôt sont manuelles, et c'est assumé : rien ne migre
 * au déploiement. Mais la base des parcours, elle, est jetable et personne ne
 * pense à elle — on modifie le schéma, on lance les parcours, et le serveur
 * fraîchement construit interroge une colonne qui n'existe pas encore.
 *
 * Ça ne se voit pas : chaque parcours attend son écran pendant deux minutes et
 * demie avant de renoncer. C'est arrivé le 2026-09-15 en ajoutant
 * `reveal_tempo`, et quinze minutes y sont passées avant de comprendre que le
 * code était bon.
 *
 * La migration part donc avec le serveur des parcours, dans la même commande
 * et avec le même environnement — c'est le seul endroit qui connaisse les
 * chemins des bases jetables.
 */
const CONFIG = readFileSync(join(import.meta.dirname, "..", "..", "playwright.config.ts"), "utf8");

describe("la base des parcours", () => {
  it("se migre dans la commande qui lève le serveur", () => {
    const commande = /command:\s*"([^"]+)"/.exec(CONFIG)?.[1];
    assert.ok(commande, "la configuration ne lève plus de serveur");
    assert.match(commande, /e2e:migrer/, "le serveur des parcours démarre sans migrer sa base");
    assert.match(commande, /e2e:serveur/, "le serveur des parcours ne démarre plus");
  });

  it("repart d'une base vide avant de migrer", () => {
    // Elle cumulait les parties de chaque poussée : trois parcours passaient
    // sur l'historique plutôt que sur ce qu'ils venaient de jouer.
    const commande = /command:\s*"([^"]+)"/.exec(CONFIG)?.[1] ?? "";
    assert.match(commande, /e2e:vider.*e2e:migrer/, "le serveur des parcours démarre sur la base d'hier");
  });

  it("reçoit l'environnement des bases jetables", () => {
    // Sans lui, la migration irait sur la base de développement.
    assert.match(CONFIG, /env:\s*\{\s*\.\.\.E2E_ENV/, "le serveur des parcours ne reçoit plus E2E_ENV");
  });
});
