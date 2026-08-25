import assert from "node:assert/strict";
import test from "node:test";
import { isInGame, parentOf } from "./routes";

test("parentOf : le menu et la connexion n'ont pas de parent", () => {
  assert.equal(parentOf("/"), null);
  assert.equal(parentOf("/login"), null);
  assert.equal(parentOf("/login?next=%2Fduel"), null);
});

test("parentOf : les écrans du menu remontent au menu", () => {
  for (const chemin of ["/duel", "/duel/match", "/duel/stats", "/options", "/nouveautes"]) {
    assert.deepEqual(parentOf(chemin), { href: "/", label: "Menu" }, chemin);
  }
});

test("parentOf : une salle remonte à son écran de création, pas au menu", () => {
  assert.deepEqual(parentOf("/duel/AB12CD"), { href: "/duel", label: "Duel" });
  assert.deepEqual(parentOf("/duel/match/AB12CD"), { href: "/duel/match", label: "Playoffs" });
});

test("isInGame : seules les salles comptent comme une partie en cours", () => {
  assert.equal(isInGame("/duel/AB12CD"), true);
  assert.equal(isInGame("/duel/match/AB12CD"), true);
  // Sinon quitter les Playoffs depuis leur écran de création, ou l'historique,
  // demanderait de confirmer l'abandon d'une partie qui n'existe pas.
  assert.equal(isInGame("/duel"), false);
  assert.equal(isInGame("/duel/match"), false);
  assert.equal(isInGame("/duel/stats"), false);
  assert.equal(isInGame("/"), false);
});
