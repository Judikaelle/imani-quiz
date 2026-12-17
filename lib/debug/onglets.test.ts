import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ONGLETS, ONGLET_PAR_DEFAUT, lienDOnglet, lienDuContenu, lienDuJoueur, ongletDemande, sectionDuContenu } from "@/lib/debug/onglets";

describe("les sections du debug", () => {
  it("reconnaît celles d'aujourd'hui, dans l'ordre voulu par Pierre", () => {
    for (const { id } of ONGLETS) assert.equal(ongletDemande(id), id);
    assert.deepEqual(
      ONGLETS.map((o) => o.id),
      ["tableau", "boite", "erreurs", "joueurs", "joueur", "contenu", "journal", "outils"],
    );
  });

  it("s'ouvre sur le tableau de bord", () => {
    // Décision de Pierre, le 14 décembre 2026 : la première question en
    // ouvrant le debug reste « est-ce que tout va bien ? ».
    assert.equal(ONGLET_PAR_DEFAUT, "tableau");
    assert.equal(lienDOnglet("tableau"), "/debug");
  });

  it("garde vivantes les adresses d'avant les refontes", () => {
    // Elles vivaient dans l'adresse pour être partagées d'un lien et gardées
    // en marque-page — et les alertes Discord y renvoient. Les casser casserait ces liens-là.
    const attendus: Record<string, string> = {
      surveillance: "tableau",
      systeme: "tableau",
      eprouver: "tableau",
      signalements: "boite",
      retours: "boite",
      questions: "contenu",
      corpus: "contenu",
      astuces: "contenu",
      dessins: "contenu",
    };
    for (const [ancien, onglet] of Object.entries(attendus)) assert.equal(ongletDemande(ancien), onglet, `« ${ancien} »`);
    for (const ancien of ["banc", "regler", "projecteur", "recap", "animations", "playoffs", "bareme"]) {
      assert.equal(ongletDemande(ancien), ONGLET_PAR_DEFAUT, `« ${ancien} » ne mène plus nulle part`);
    }
  });

  it("ouvre la bonne vue du Contenu, ancienne adresse comprise", () => {
    assert.equal(sectionDuContenu("astuces", undefined), "astuces");
    assert.equal(sectionDuContenu("dessins", undefined), "dessins");
    assert.equal(sectionDuContenu("corpus", undefined), "corpus");
    assert.equal(sectionDuContenu("questions", undefined), "corpus");
    assert.equal(sectionDuContenu("contenu", "dessins"), "dessins");
    assert.equal(sectionDuContenu("contenu", "astuces"), "astuces");
    assert.equal(sectionDuContenu("contenu", undefined), "corpus");
    assert.equal(sectionDuContenu("contenu", "nimporte-quoi"), "corpus");
  });

  it("retombe sur l'accueil plutôt que sur du vide", () => {
    assert.equal(ongletDemande(undefined), ONGLET_PAR_DEFAUT);
    assert.equal(ongletDemande(""), ONGLET_PAR_DEFAUT);
    assert.equal(ongletDemande("nimporte-quoi"), ONGLET_PAR_DEFAUT);
  });

  it("met l'accueil à la racine, et les autres en paramètre", () => {
    assert.equal(lienDOnglet(ONGLET_PAR_DEFAUT), "/debug");
    assert.equal(lienDOnglet("boite"), "/debug?onglet=boite");
    assert.equal(lienDOnglet("outils"), "/debug?onglet=outils");
    assert.equal(lienDuContenu("corpus"), "/debug?onglet=contenu");
    assert.equal(lienDuContenu("corpus", { q: "cg-x" }), "/debug?onglet=contenu&q=cg-x");
    assert.equal(lienDuContenu("astuces", { lot: "3" }), "/debug?onglet=contenu&section=astuces&lot=3");
    // Un pseudo s'écrit comme on l'a choisi : espaces, « & » et accents passent encodés.
    assert.equal(lienDuJoueur("Léa & Co"), "/debug?onglet=joueur&pseudo=L%C3%A9a+%26+Co");
  });

  it("ne range aucun ancien nom vers une section qui n'existe pas", () => {
    const ids = ONGLETS.map((o) => o.id as string);
    for (const ancien of ["surveillance", "systeme", "eprouver", "banc", "regler", "questions", "signalements", "retours", "corpus", "astuces", "dessins"]) {
      assert.ok(ids.includes(ongletDemande(ancien)), `« ${ancien} » mène hors des sections`);
    }
  });
});
