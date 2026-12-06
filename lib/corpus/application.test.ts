import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { aTrancher, bilanDuLot, cibleAnglaiseDe, cibleDe, corpsDe, entreesDeLaVue, jugerCorrection, planDe, propositionDe, type Sort, sourceDe } from "./application";
import type { AstuceRendue } from "./lots";

const entree = (plus: Partial<AstuceRendue> = {}): AstuceRendue => ({
  id: "q1",
  astuce: "Une astuce courte.",
  dessin: "non",
  ...plus,
});

const sort = (plus: Partial<Sort> = {}): Sort => ({ decision: null, astuce: null, information: null, appliqueeLe: null, ...plus });

describe("ce qu'une entrée d'un lot écrirait", () => {
  it("part telle quelle quand rien ne la signale", () => {
    assert.deepEqual(cibleDe(entree({ information: " Info. " }), undefined), { astuce: "Une astuce courte.", information: "Info." });
  });

  it("attend une personne quand elle porte une réserve ou un fait à vérifier", () => {
    assert.equal(aTrancher(entree({ pourPierre: "trop savante ?" })), true);
    assert.equal(aTrancher(entree({ aVerifier: "la date" })), true);
    assert.equal(aTrancher(entree({ pourPierre: "  " })), false);
    assert.deepEqual(cibleDe(entree({ aVerifier: "la date" }), undefined), {
      retenue: "a-trancher",
      pourquoi: "signalée, pas encore tranchée",
    });
  });

  it("part une fois gardée", () => {
    assert.deepEqual(cibleDe(entree({ aVerifier: "la date" }), sort({ decision: "gardee" })), {
      astuce: "Une astuce courte.",
      information: null,
    });
  });

  it("part corrigée, avec ce que la relecture a écrit et non le lot", () => {
    const c = cibleDe(entree({ information: "Celle du lot." }), sort({ decision: "corrigee", astuce: "La reprise.", information: "" }));
    assert.deepEqual(c, { astuce: "La reprise.", information: null });
  });

  it("ne part pas écartée, même sans signalement", () => {
    assert.equal("retenue" in cibleDe(entree(), sort({ decision: "ecartee" })), true);
  });

  it("ne repart pas une fois appliquée", () => {
    const c = cibleDe(entree(), sort({ decision: "gardee", appliqueeLe: new Date() }));
    assert.equal("retenue" in c && c.retenue, "deja");
  });
});

describe("l'anglais qui part avec le français", () => {
  const avis = { decision: "corrigee" as const, astuce: "La neuve.", information: "Le corps neuf.", pourquoi: "Faux.", sources: [], par: "Claude", le: "2026-12-06", anglais: { astuce: "The new one.", information: "The new body." } };

  it("suit l'avis quand on le suit", () => {
    const e = entree({ aVerifier: "la date", avis });
    const c = cibleDe(e, sort({ decision: "corrigee", astuce: "La neuve.", information: "Le corps neuf." }));
    assert.deepEqual(cibleAnglaiseDe(e, c as { astuce: string | null; information: string | null }), { astuce: "The new one.", information: "The new body." });
  });

  it("suit l'astuce du lot quand l'avis la garde", () => {
    const e = entree({ aVerifier: "la date", avis: { ...avis, decision: "gardee", astuce: undefined, information: undefined, anglais: { astuce: "A short hint." } } });
    const c = cibleDe(e, sort({ decision: "gardee" }));
    assert.deepEqual(cibleAnglaiseDe(e, c as { astuce: string | null; information: string | null }), { astuce: "A short hint.", information: null });
  });

  it("n'est pas connu d'une correction retouchée à la main, ni d'une entrée sans avis", () => {
    const e = entree({ aVerifier: "la date", avis });
    assert.equal(cibleAnglaiseDe(e, { astuce: "Une autre.", information: "Le corps neuf." }), null);
    assert.equal(cibleAnglaiseDe(e, { astuce: "La neuve.", information: "Un autre corps." }), null);
    assert.equal(cibleAnglaiseDe(entree(), { astuce: "Une astuce courte.", information: null }), null);
  });

  it("laisse l'explication anglaise quand le français ne touche pas à la sienne", () => {
    const e = entree({ aVerifier: "la date", avis });
    assert.deepEqual(cibleAnglaiseDe(e, { astuce: "La neuve.", information: null }), { astuce: "The new one.", information: null });
  });
});

describe("l'explication et sa source", () => {
  const avecSource = "Le corps.\nSur deux lignes.\n\nSource : https://exemple.org";

  it("sépare le corps de la source", () => {
    assert.equal(corpsDe(avecSource), "Le corps.\nSur deux lignes.");
    assert.equal(sourceDe(avecSource), "\n\nSource : https://exemple.org");
    assert.equal(sourceDe("Sans source."), "");
    assert.equal(corpsDe(null), "");
  });

  it("reconnaît aussi la source écrite à la suite de la dernière phrase", () => {
    const enLigne = "Décrit en 1937. Source : https://exemple.org/a";
    assert.equal(corpsDe(enLigne), "Décrit en 1937.");
    assert.equal(sourceDe(enLigne), " Source : https://exemple.org/a");
  });

  it("prend la dernière mention, au pluriel comme au singulier", () => {
    const deux = "Selon la Source : un témoin. Sources : https://a.org ; https://b.org";
    assert.equal(corpsDe(deux), "Selon la Source : un témoin.");
    assert.equal(sourceDe(deux), " Sources : https://a.org ; https://b.org");
  });
});

describe("le plan d'écriture d'une question", () => {
  const exporte = { mnemonic: null, explanation: "Ancien corps.\n\nSource : https://exemple.org" };

  it("écrit l'astuce et remplace le corps de l'explication en gardant la source", () => {
    const plan = planDe({ astuce: "Neuve.", information: "Nouveau corps." }, exporte, exporte);
    assert.deepEqual(plan, {
      ecrire: { mnemonic: "Neuve.", explanation: "Nouveau corps.\n\nSource : https://exemple.org" },
    });
  });

  it("garde la source écrite en ligne, sans la doubler si l'information la recopie", () => {
    const enLigne = { mnemonic: null, explanation: "Ancien corps. Source : https://exemple.org" };
    const plan = planDe({ astuce: null, information: "Nouveau corps. Source : https://exemple.org" }, enLigne, enLigne);
    assert.deepEqual(plan, { ecrire: { explanation: "Nouveau corps. Source : https://exemple.org" } });
  });

  it("n'écrit rien quand la base dit déjà la même chose", () => {
    const actuel = { mnemonic: "Neuve.", explanation: "Nouveau corps.\n\nSource : https://exemple.org" };
    assert.deepEqual(planDe({ astuce: "Neuve.", information: "Nouveau corps." }, actuel, exporte), { ecrire: {} });
  });

  it("laisse une astuce retouchée depuis l'export", () => {
    const actuel = { ...exporte, mnemonic: "Écrite à la main depuis." };
    assert.deepEqual(planDe({ astuce: "Neuve.", information: null }, actuel, exporte), {
      conflit: "l'astuce a changé dans la base depuis l'export",
    });
  });

  it("laisse une explication retouchée depuis l'export", () => {
    const actuel = { ...exporte, explanation: "Corrigée depuis.\n\nSource : https://exemple.org" };
    assert.deepEqual(planDe({ astuce: null, information: "Nouveau corps." }, actuel, exporte), {
      conflit: "l'explication a changé dans la base depuis l'export",
    });
  });

  it("efface une astuce trop longue que le lot a laissée vide", () => {
    const long = { mnemonic: "x".repeat(150), explanation: null };
    assert.deepEqual(planDe({ astuce: null, information: null }, long, long), { ecrire: { mnemonic: null } });
  });

  it("refuse une explication qui, source comprise, ne se retoucherait plus", () => {
    const plan = planDe({ astuce: null, information: "y".repeat(1190) }, exporte, exporte);
    assert.equal("conflit" in plan, true);
  });
});

describe("une correction saisie à l'écran", () => {
  it("tient dans les limites du jeu", () => {
    assert.deepEqual(jugerCorrection("Courte.", ""), []);
    assert.equal(jugerCorrection("z".repeat(101), "").length, 1);
    assert.equal(jugerCorrection("", "w".repeat(1201)).length, 1);
  });

  it("ne peut pas être vide : ne rien écrire, c'est écarter", () => {
    assert.equal(jugerCorrection("  ", "").length, 1);
  });
});

describe("la proposition d'une relecture", () => {
  it("se lit après « Proposée : », même quand elle cite entre guillemets et qu'une note la suit", () => {
    assert.deepEqual(propositionDe("Redit la réponse. Proposée : « Le Nil coule vers le nord. »"), { astuce: "Le Nil coule vers le nord." });
    assert.deepEqual(
      propositionDe("Faible. Proposée : « « Ôte-toi de mon soleil », répond DIOGÈNE. » (corrigée : à Corinthe, « au soleil »)"),
      { astuce: "« Ôte-toi de mon soleil », répond DIOGÈNE." },
    );
  });

  it("propose aussi de n'en mettre aucune, ou rien", () => {
    assert.deepEqual(propositionDe("Le nom suffit. Proposée : la laisser vide — un nom propre sans prise."), { vide: true });
    assert.equal(propositionDe("Une réserve sans proposition."), null);
    assert.equal(propositionDe(undefined), null);
    assert.equal(propositionDe("Proposée : « jamais refermée"), null);
  });
});

describe("les vues de Debug › Astuces", () => {
  const entrees = [
    entree({ id: "a", pourPierre: "doute" }),
    entree({ id: "b", aVerifier: "date" }),
    entree({ id: "c" }),
    entree({ id: "d", aVerifier: "date" }),
  ];
  const sorts = new Map<string, Sort>([
    ["b", sort({ decision: "gardee" })],
    ["c", sort({ appliqueeLe: new Date() })],
    ["d", sort({ appliqueeLe: new Date() })],
  ]);

  it("montre à trancher les seules entrées signalées, ni tranchées ni parties", () => {
    assert.deepEqual(entreesDeLaVue(entrees, sorts, "a-trancher").map((e) => e.id), ["a"]);
  });

  it("montre tranchées celles qui ont une décision", () => {
    assert.deepEqual(entreesDeLaVue(entrees, sorts, "tranchees").map((e) => e.id), ["b"]);
    assert.equal(entreesDeLaVue(entrees, sorts, "toutes").length, 4);
  });

  it("fait le bilan du lot", () => {
    assert.deepEqual(bilanDuLot(entrees, sorts), { total: 4, aTrancher: 1, tranchees: 1, appliquees: 2 });
  });
});
