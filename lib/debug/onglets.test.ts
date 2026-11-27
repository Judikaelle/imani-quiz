import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ONGLETS, ONGLET_PAR_DEFAUT, OUTILS, OUTIL_PAR_DEFAUT, lienDOnglet, ongletDemande, outilDemande } from "@/lib/debug/onglets";

describe("les sections du debug", () => {
  it("reconnaît les quatre d'aujourd'hui", () => {
    for (const { id } of ONGLETS) assert.equal(ongletDemande(id), id);
  });

  it("garde vivantes les adresses d'avant la refonte", () => {
    // Elles vivaient dans l'adresse pour être partagées d'un lien et gardées
    // en marque-page. Les casser casserait ces liens-là.
    assert.equal(ongletDemande("banc"), ONGLET_PAR_DEFAUT);
    assert.equal(ongletDemande("questions"), "corpus");
    for (const ancien of ["projecteur", "recap", "animations", "playoffs", "bareme"]) {
      assert.equal(ongletDemande(ancien), "eprouver", `« ${ancien} » ne mène plus nulle part`);
    }
  });

  it("n'a plus d'onglet « Régler » : le Banc d'essai est retiré", () => {
    // Retiré le 27 novembre 2026. Une adresse gardée sur l'ancien onglet
    // ouvre l'accueil, qui n'est plus lui.
    assert.ok(!ONGLETS.some((o) => (o.label as string) === "Régler"));
    assert.equal(ongletDemande("regler"), ONGLET_PAR_DEFAUT);
    assert.notEqual(ONGLET_PAR_DEFAUT as string, "regler");
  });

  it("retombe sur l'accueil plutôt que sur du vide", () => {
    assert.equal(ongletDemande(undefined), ONGLET_PAR_DEFAUT);
    assert.equal(ongletDemande(""), ONGLET_PAR_DEFAUT);
    assert.equal(ongletDemande("nimporte-quoi"), ONGLET_PAR_DEFAUT);
  });

  it("met l'accueil à la racine, et les autres en paramètre", () => {
    // `/debug` doit ouvrir l'accueil sans query : c'est l'adresse qu'on tape.
    assert.equal(lienDOnglet(ONGLET_PAR_DEFAUT), "/debug");
    assert.equal(lienDOnglet("corpus"), "/debug?onglet=corpus");
  });

  it("ne range aucun ancien nom vers une section qui n'existe pas", () => {
    const ids = ONGLETS.map((o) => o.id);
    for (const ancien of ["banc", "regler", "questions", "projecteur", "recap", "animations", "playoffs", "bareme"]) {
      assert.ok(ids.includes(ongletDemande(ancien)), `« ${ancien} » mène hors des sections`);
    }
  });
});

describe("les outils d'Éprouver", () => {
  it("reconnaît les deux", () => {
    for (const { id } of OUTILS) assert.equal(outilDemande(id, undefined), id);
  });

  it("rouvre l'outil que désignait l'ancien onglet", () => {
    // Une adresse gardée sur « bareme » doit rouvrir le barème, et non
    // l'outil par défaut parce que le paramètre a changé de nom entre-temps.
    assert.equal(outilDemande(undefined, "bareme"), "bareme");
    assert.equal(outilDemande(undefined, "animations"), "pieces");
  });

  it("rouvre le défaut pour les outils partis avec le duel", () => {
    // La partie fabriquée et le simulateur de Playoffs ouvraient des écrans
    // du duel : une adresse gardée sur eux ne doit pas mener à une page vide.
    for (const ancien of ["playoffs", "projecteur", "recap"]) {
      assert.equal(outilDemande(undefined, ancien), OUTIL_PAR_DEFAUT, ancien);
    }
    for (const ancien of ["partie", "playoffs"]) {
      assert.equal(outilDemande(ancien, undefined), OUTIL_PAR_DEFAUT, ancien);
    }
  });

  it("laisse l'outil demandé l'emporter sur l'ancien onglet", () => {
    assert.equal(outilDemande("bareme", "animations"), "bareme");
  });

  it("retombe sur le premier outil", () => {
    assert.equal(outilDemande(undefined, undefined), OUTIL_PAR_DEFAUT);
    assert.equal(outilDemande("nimporte-quoi", "eprouver"), OUTIL_PAR_DEFAUT);
  });
});
