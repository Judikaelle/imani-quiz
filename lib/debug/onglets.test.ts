import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ONGLETS, ONGLET_PAR_DEFAUT, lienDOnglet, ongletDemande } from "@/lib/debug/onglets";

describe("les sections du debug", () => {
  it("reconnaît celles d'aujourd'hui", () => {
    for (const { id } of ONGLETS) assert.equal(ongletDemande(id), id);
  });

  it("s'ouvre sur la Surveillance", () => {
    // Décision de Pierre, le 4 décembre 2026 : la première question en
    // ouvrant le debug est « est-ce que tout va bien ? ».
    assert.equal(ONGLET_PAR_DEFAUT, "surveillance");
    assert.equal(lienDOnglet("surveillance"), "/debug");
  });

  it("n'a plus ni Éprouver ni Système : ils mènent à la Surveillance", () => {
    for (const parti of ["eprouver", "systeme"]) {
      assert.ok(!ONGLETS.some((o) => (o.id as string) === parti), `« ${parti} » est encore là`);
      assert.equal(ongletDemande(parti), "surveillance");
    }
  });

  it("garde vivantes les adresses d'avant les refontes", () => {
    // Elles vivaient dans l'adresse pour être partagées d'un lien et gardées
    // en marque-page. Les casser casserait ces liens-là.
    assert.equal(ongletDemande("questions"), "corpus");
    for (const ancien of ["banc", "regler", "projecteur", "recap", "animations", "playoffs", "bareme"]) {
      assert.equal(ongletDemande(ancien), ONGLET_PAR_DEFAUT, `« ${ancien} » ne mène plus nulle part`);
    }
  });

  it("retombe sur l'accueil plutôt que sur du vide", () => {
    assert.equal(ongletDemande(undefined), ONGLET_PAR_DEFAUT);
    assert.equal(ongletDemande(""), ONGLET_PAR_DEFAUT);
    assert.equal(ongletDemande("nimporte-quoi"), ONGLET_PAR_DEFAUT);
  });

  it("met l'accueil à la racine, et les autres en paramètre", () => {
    assert.equal(lienDOnglet(ONGLET_PAR_DEFAUT), "/debug");
    assert.equal(lienDOnglet("corpus"), "/debug?onglet=corpus");
    assert.equal(lienDOnglet("outils"), "/debug?onglet=outils");
  });

  it("ne range aucun ancien nom vers une section qui n'existe pas", () => {
    const ids = ONGLETS.map((o) => o.id as string);
    for (const ancien of ["systeme", "eprouver", "banc", "regler", "questions", "projecteur", "recap", "animations", "playoffs", "bareme"]) {
      assert.ok(ids.includes(ongletDemande(ancien)), `« ${ancien} » mène hors des sections`);
    }
  });
});
