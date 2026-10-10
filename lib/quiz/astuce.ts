/**
 * L'astuce mnémotechnique, mise en valeur.
 *
 * Les astuces marquent leur crochet en capitales : « SATURne est SATURée de
 * lunes », « Griffith a laissé sa GRIFFE sur le montage ». C'est la convention
 * des consignes de vérification, et la passe du 10 octobre 2026 l'a gardée.
 * L'écran en fait du gras de couleur, comme la maquette de la trappe
 * (« **Satur**ne est **satur**ée ») — demande de Pierre du même jour —, sans
 * toucher au texte, qui reste lisible tel quel partout où il n'est pas mis en
 * forme, dans Hyphe notamment.
 *
 * TOUTE CAPITALE N'EST PAS UN CROCHET : les sigles (ADN, NBA), les chiffres
 * romains (Louis XIV, le XIXe siècle) et les formules (H2O, CO2, NaHCO₃)
 * restent tels quels.
 */

export interface MorceauDAstuce {
  texte: string;
  /** Le crochet : à mettre en valeur. */
  fort: boolean;
}

/**
 * Les sigles des astuces écrites, qu'on ne prend pas pour un crochet. Une
 * liste plutôt qu'une règle : « RATIO » ou « BES » ont la forme d'un sigle et
 * sont des crochets — seule la lecture départage.
 */
const SIGLES = new Set([
  "ADN",
  "ARN",
  "NBA",
  "PUBG",
  "DNS",
  "IP",
  "UV",
  "JO",
  "SI",
  "IRM",
  "ONU",
  "NASA",
  "URSS",
  "USA",
  "OTAN",
  "UNESCO",
  "BBC",
  "HBO",
  "UEFA",
  "PIB",
  "SNCF",
  "CNRS",
  "TGV",
  "IS",
  "LM",
]);

const ROMAIN = /^[IVXLCDM]+(?:e|er|re|ème)?$/;
const AVEC_UN_CHIFFRE = /[\d₀-₉]/;

/**
 * L'astuce en morceaux, chacun fort ou non : les suites de deux capitales et
 * plus, hors sigles, chiffres romains et formules.
 */
export function morceauxDAstuce(texte: string): MorceauDAstuce[] {
  const morceaux: MorceauDAstuce[] = [];
  let reste = 0;
  const pousser = (t: string, fort: boolean) => {
    if (!t) return;
    const dernier = morceaux.at(-1);
    if (dernier && dernier.fort === fort) dernier.texte += t;
    else morceaux.push({ texte: t, fort });
  };
  for (const mot of texte.matchAll(/[\p{L}\p{N}₀-₉]+/gu)) {
    const debutDuMot = mot.index;
    const leMot = mot[0];
    if (AVEC_UN_CHIFFRE.test(leMot) || ROMAIN.test(leMot)) continue;
    for (const suite of leMot.matchAll(/\p{Lu}{2,}/gu)) {
      if (SIGLES.has(suite[0]) && suite[0] === leMot) continue;
      const debut = debutDuMot + suite.index;
      pousser(texte.slice(reste, debut), false);
      pousser(suite[0], true);
      reste = debut + suite[0].length;
    }
  }
  pousser(texte.slice(reste), false);
  return morceaux;
}
