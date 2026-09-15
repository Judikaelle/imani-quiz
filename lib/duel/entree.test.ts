import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { codeNormalise, deciderEntree } from "@/lib/duel/entree";

const salle = (suite: Partial<{ status: string; hostUsername: string; guestUsername: string | null }> = {}) => ({
  status: "waiting",
  hostUsername: "pierre",
  guestUsername: null,
  ...suite,
});

describe("qui entre dans une salle", () => {
  it("rend sa salle à qui est déjà dedans, quel que soit l'état", () => {
    // Rafraîchir sa page au milieu d'une partie ne doit pas fermer la porte.
    for (const status of ["waiting", "playing", "finished", "abandoned"]) {
      assert.deepEqual(deciderEntree(salle({ status }), "pierre"), { quoi: "dedans" }, status);
      assert.deepEqual(deciderEntree(salle({ status, guestUsername: "tony" }), "tony"), { quoi: "dedans" }, status);
    }
  });

  it("ne fait pas de l'hôte son propre invité", () => {
    // Le code est sous ses yeux dans le salon. Il devenait son propre invité :
    // un seul compte des deux côtés, et un duel qui ne se joue plus.
    assert.deepEqual(deciderEntree(salle(), "pierre"), { quoi: "dedans" });
  });

  it("installe l'arrivant quand la place est libre et la salle en attente", () => {
    assert.deepEqual(deciderEntree(salle(), "tony"), { quoi: "prendre-la-place" });
  });

  it("dit « complet » plutôt qu'« introuvable » quand la place est prise", () => {
    // « Introuvable » laisserait croire à un code mal tapé.
    assert.deepEqual(deciderEntree(salle({ guestUsername: "tony" }), "mallory"), { quoi: "complet" });
  });

  it("n'ouvre pas une salle morte", () => {
    for (const status of ["playing", "finished", "abandoned"]) {
      assert.deepEqual(deciderEntree(salle({ status }), "tony"), { quoi: "introuvable" }, status);
    }
  });

  it("n'ouvre rien quand il n'y a pas de salle", () => {
    assert.deepEqual(deciderEntree(undefined, "tony"), { quoi: "introuvable" });
    assert.deepEqual(deciderEntree(null, "tony"), { quoi: "introuvable" });
  });
});

describe("le code tel qu'on le tape", () => {
  it("tolère la casse et les espaces", () => {
    assert.equal(codeNormalise("  ab12c "), "AB12C");
    assert.equal(codeNormalise("AB12C"), "AB12C");
  });
});
