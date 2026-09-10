import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CAS } from "./cas";
import { fabriquerPartie } from "./partie-fabriquee";
import { REGLAGE_DEFAUT } from "./reglage";

const CHRONO_MS = 15_000;

describe("les cas du Banc", () => {
  for (const [nom, cas] of Object.entries(CAS)) {
    it(`« ${cas.label} » tombe bien sur le scénario ${cas.scenario}`, () => {
      // Sans cette garde, on réglerait consciencieusement les temps d'un
      // scénario en en regardant un autre — et sans jamais s'en apercevoir,
      // puisque les deux se ressemblent à l'écran.
      const questions = fabriquerPartie(cas.partie(), REGLAGE_DEFAUT.temps, CHRONO_MS);
      const visee = questions[cas.rang];
      assert.ok(visee, `${nom} : le rang ${cas.rang} n'existe pas dans la partie`);
      assert.equal(visee.script.id, cas.scenario, `${nom} : le projecteur raconte « ${visee.script.id} »`);
    });
  }

  it("chaque cas est suivi d'une question, sauf celui qui veut être le dernier", () => {
    // La dernière question d'un duel devient toujours « verdict » : sans une
    // question derrière, tous les cas auraient raconté la même histoire.
    for (const [nom, cas] of Object.entries(CAS)) {
      const questions = fabriquerPartie(cas.partie(), REGLAGE_DEFAUT.temps, CHRONO_MS);
      const estDerniere = cas.rang === questions.length - 1;
      assert.equal(estDerniere, cas.scenario === "verdict", `${nom} : ${estDerniere ? "rien ne suit le cas" : "une question suit le cas alors qu'il veut être le dernier"}`);
    }
  });

  it("l'échauffement ouvre une série des deux côtés", () => {
    // La moitié des macarons attendent une série : sans elle, on ne pourrait
    // pas les regarder.
    const questions = fabriquerPartie(CAS["pari-perdu"].partie(), REGLAGE_DEFAUT.temps, CHRONO_MS);
    assert.equal(questions[0].facts.correctA, true);
    assert.equal(questions[1].facts.correctA, true);
  });

  it("le dépassement change vraiment la tête du duel", () => {
    const questions = fabriquerPartie(CAS.depassement.partie(), REGLAGE_DEFAUT.temps, CHRONO_MS);
    const visee = questions[CAS.depassement.rang];
    assert.equal(visee.changementDeTete, true, "la tête n'a pas changé de main");
    assert.ok(visee.avantMien < visee.avantSien, "l'adversaire menait avant");
    assert.ok(visee.apresMien > visee.apresSien, "et ne mène plus après");
  });

  it("une question sans réponse ne compte de série pour personne", () => {
    const questions = fabriquerPartie(CAS["sans-reponse"].partie(), REGLAGE_DEFAUT.temps, CHRONO_MS);
    const visee = questions[CAS["sans-reponse"].rang];
    assert.equal(visee.facts.correctA, null);
    assert.equal(visee.facts.stakeA, null, "sans réponse, aucune annonce n'a été posée");
  });
});

describe("fabriquerPartie — les scores se cumulent", () => {
  it("le total d'après est celui d'avant plus les points de la question", () => {
    const questions = fabriquerPartie(CAS["photo-finish"].partie(), REGLAGE_DEFAUT.temps, CHRONO_MS);
    for (const q of questions) {
      assert.equal(q.apresMien, q.avantMien + q.ptsMien);
      assert.equal(q.apresSien, q.avantSien + q.ptsSien);
    }
    // Et chaque question repart du total de la précédente.
    for (let i = 1; i < questions.length; i++) {
      assert.equal(questions[i].avantMien, questions[i - 1].apresMien);
    }
  });

  it("suit les durées du profil qu'on lui donne", () => {
    const rapide = { ...REGLAGE_DEFAUT.temps, question: 1000 };
    const [normal] = fabriquerPartie(CAS.standard.partie(), REGLAGE_DEFAUT.temps, CHRONO_MS);
    const [court] = fabriquerPartie(CAS.standard.partie(), rapide, CHRONO_MS);
    assert.ok(court.script.totalMs < normal.script.totalMs, "le profil du Banc n'atteint pas le scénario");
  });
});
