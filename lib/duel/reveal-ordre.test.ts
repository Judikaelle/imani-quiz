import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { type RevealFacts, type RevealShown, revealScript } from "./reveal-script";

/**
 * L'ordre de dévoilement, scénario par scénario.
 *
 * C'est la colonne « ce qu'on veut » du document de dévoilement, rendue
 * vérifiable. Elle est le cœur du projecteur et la chose la plus facile à
 * casser sans s'en apercevoir : un temps déplacé change le récit et ne change
 * rien qu'un autre test regarde — les durées restent justes, les chapitres ne
 * reculent toujours pas, et personne ne voit que la chute tombe avant la
 * blague.
 *
 * La notation est celle du document : 1 l'énoncé, 2 et 3 les deux annonces,
 * 4 et 5 les deux réponses, 6 le verdict. Le « + » dit que deux éléments
 * paraissent dans le même temps.
 *
 * Les faits sont choisis pour que LE PREMIER RÔLE SOIT TOUJOURS A — celui qui
 * regarde. Chez « Le pari perdu » c'est le hardi, chez « Tout les oppose »
 * celui qui a le plus misé, chez « Le forfait » celui qui a joué : sans ça les
 * numéros du document ne désigneraient pas la même personne d'un scénario à
 * l'autre.
 */

const NUMERO: Partial<Record<keyof RevealShown, number>> = {
  question: 1,
  stakeA: 2,
  stakeB: 3,
  bubbleA: 4,
  bubbleB: 5,
  answer: 6,
};

/** La suite des temps, dans la notation du document. */
function suite(facts: RevealFacts): string[] {
  const script = revealScript(facts);
  const out: string[] = [];
  for (const step of script.steps) {
    const numeros = (Object.keys(step.add) as (keyof RevealShown)[])
      .map((k) => NUMERO[k])
      .filter((n): n is number => n !== undefined)
      .sort((a, b) => a - b);
    // Les temps qui ne dévoilent rien du récit — le décompte, la course, la
    // courbe, le silence de « Dernière question ! » — ne sont pas numérotés.
    if (numeros.length > 0) out.push(numeros.join("+"));
  }
  return out;
}

const base: RevealFacts = {
  stakeA: "medium",
  stakeB: "medium",
  correctA: true,
  correctB: true,
  msA: 4000,
  msB: 6000,
  memeChoix: null,
  leadChanged: false,
  last: false,
};

/** Chaque ligne : le scénario attendu, sa suite, et les faits qui l'amènent. */
const TABLE: [string, string[], Partial<RevealFacts>][] = [
  ["desert", ["1", "4", "5", "2", "3", "6"], { stakeA: "low", stakeB: "unsure", correctA: false, correctB: false, memeChoix: true }],
  ["desert-2", ["1", "4", "2", "5", "3", "6"], { stakeA: "low", stakeB: "unsure", correctA: false, correctB: false, memeChoix: false }],
  ["double-faute", ["2", "3", "1", "4", "5", "6"], { stakeA: "high", stakeB: "certain", correctA: false, correctB: false }],
  ["pari-perdu", ["1", "2", "4", "5", "6", "3"], { stakeA: "certain", stakeB: "low", correctA: false, correctB: true }],
  ["extremes", ["1", "2", "3", "4", "5", "6"], { stakeA: "certain", stakeB: "low", correctA: true, correctB: false }],
  ["aucun-ne-cede", ["1", "2", "4", "3", "5", "6"], { stakeA: "certain", stakeB: "high" }],
  ["la-chatte", ["1", "4", "5", "2", "3", "6"], { stakeA: "low", stakeB: "unsure" }],
  ["photo-finish", ["1", "4", "5", "6", "2", "3"], { stakeA: "medium", stakeB: "high", msB: 4300 }],
  ["photo-finish-2", ["1", "2+3", "4+5", "6"], { stakeA: "medium", stakeB: "medium", msB: 4300 }],
  ["meme-mise", ["1", "2+3", "4", "5", "6"], { stakeA: "unsure", stakeB: "unsure", correctB: false }],
  ["depassement", ["1", "2", "4", "3", "5", "6"], { stakeA: "medium", stakeB: "unsure", correctB: false, leadChanged: true }],
  ["verdict", ["2", "3", "1", "4", "5", "6"], { stakeA: "medium", stakeB: "unsure", correctB: false, last: true }],
  ["standard", ["1", "2", "3", "4", "5", "6"], { stakeA: "medium", stakeB: "high", correctA: false }],
  ["silence", ["1", "6", "2+3", "4+5"], { stakeA: null, stakeB: null, correctA: null, correctB: null, msA: null, msB: null }],
  ["forfait", ["1", "6", "2", "4", "5"], { stakeA: "high", stakeB: null, correctB: null, msB: null }],
];

describe("l'ordre de dévoilement", () => {
  for (const [scenario, attendu, faits] of TABLE) {
    it(`« ${scenario} » raconte ${attendu.join(", ")}`, () => {
      const complets: RevealFacts = { ...base, ...faits };
      assert.equal(
        revealScript(complets).id,
        scenario,
        "ces faits n'amènent pas le scénario qu'on voulait regarder",
      );
      assert.deepEqual(suite(complets), attendu);
    });
  }

  it("aucun récit ne dévoile deux fois le même élément", () => {
    for (const [scenario, , faits] of TABLE) {
      const plats = suite({ ...base, ...faits }).flatMap((t) => t.split("+"));
      assert.equal(new Set(plats).size, plats.length, `${scenario} dévoile deux fois la même chose`);
    }
  });

  it("le nom du temps fort tombe sur le verdict, jamais avant", () => {
    // La règle qui ferme les fuites : rien de ce qui découle du résultat ne
    // paraît avant le résultat. Le carton-titre nomme le scénario — « Le
    // désert » lu avant les réponses, c'est savoir que personne n'a trouvé.
    for (const [scenario, , faits] of TABLE) {
      const script = revealScript({ ...base, ...faits });
      assert.notEqual(script.stingerAfter, null, `${scenario} n'a pas de carton-titre`);
      assert.equal(
        script.steps[script.stingerAfter!].add.answer,
        true,
        `${scenario} annonce son temps fort avant le verdict`,
      );
    }
  });
});
