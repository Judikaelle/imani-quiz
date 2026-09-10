/**
 * Ce qu'un macaron a le droit de regarder, et comment il en décide.
 *
 * Le contexte est calculé UNE FOIS PAR CÔTÉ, du point de vue de ce côté : la
 * série est la sienne, `serieAdverse` celle d'en face. Un macaron déclare
 * ensuite « quand la série atteint 2 » sans savoir de quel joueur il parle —
 * c'est `cible` qui décide sur quelle colonne il se colle, et le contexte qui
 * décide s'il se colle.
 *
 * Tout est dérivé de ce que le projecteur a déjà sous la main (voir les
 * calculs en tête de duel-reveal.tsx) : rien ne traverse le réseau pour un
 * macaron, et les deux écrans arrivent donc au même résultat.
 */
import type { DeclencheurDef, VariableMacaron } from "@/lib/reveal/reglage";

/** L'annonce la plus haute de l'échelle — au-delà, on ne peut plus s'avancer. */
const CERTITUDE_HARDIE = 3;

export interface ContexteMacaron {
  /** La série de ce côté, telle que le projecteur a le droit de la connaître. */
  serie: number;
  serieAdverse: number;
  /** `null` tant que le verdict n'est pas tombé, ou si personne n'a répondu. */
  juste: boolean | null;
  justeAdverse: boolean | null;
  /** Rang sur l'échelle de certitude (0 à 4), ou −1 sans annonce. */
  certitude: number;
  certitudeAdverse: number;
  msReponse: number | null;
  msAdverse: number | null;
  /** La tête du duel a-t-elle changé de main sur cette question. */
  changementDeTete: boolean;
  /** Ce côté mène-t-il, une fois les points de la question donnés. */
  meneur: boolean;
  derniereQuestion: boolean;
}

/**
 * Ce que chaque variable vaut dans un contexte donné.
 *
 * `null` veut dire « la question ne se pose pas » — pas de réponse des deux
 * côtés, donc pas d'écart de temps. Une comparaison contre `null` est fausse,
 * ce qui est le comportement voulu : un macaron ne se colle pas faute d'avoir
 * pu vérifier sa condition.
 */
export function valeurDe(variable: VariableMacaron, ctx: ContexteMacaron): number | boolean | null {
  switch (variable) {
    case "serie": return ctx.serie;
    case "serieAdverse": return ctx.serieAdverse;
    case "certitude": return ctx.certitude;
    case "certitudeAdverse": return ctx.certitudeAdverse;
    case "ecartCertitude":
      return ctx.certitude < 0 || ctx.certitudeAdverse < 0 ? null : Math.abs(ctx.certitude - ctx.certitudeAdverse);
    case "ecartTempsMs":
      return ctx.msReponse === null || ctx.msAdverse === null ? null : Math.abs(ctx.msReponse - ctx.msAdverse);
    case "juste": return ctx.juste;
    case "toutFaux": return ctx.juste === false && ctx.justeAdverse === false;
    case "toutJuste": return ctx.juste === true && ctx.justeAdverse === true;
    case "changementDeTete": return ctx.changementDeTete;
    // Ce côté s'est avancé haut sur l'échelle, et s'est trompé. C'est le
    // renversement que le scénario « pari perdu » raconte, exprimé en
    // variable pour qu'un macaron puisse le viser sans connaître le scénario.
    case "pariPerdu": return ctx.certitude >= CERTITUDE_HARDIE && ctx.juste === false;
    case "derniereQuestion": return ctx.derniereQuestion;
  }
}

/**
 * Le macaron se colle-t-il ?
 *
 * L'opérateur `vrai` existe pour les variables qui sont déjà des oui/non :
 * écrire « toutFaux == 1 » aurait marché et se serait mal lu, dans le fichier
 * comme dans le Banc.
 */
export function evaluerDeclencheur(d: DeclencheurDef, ctx: ContexteMacaron): boolean {
  const v = valeurDe(d.variable, ctx);
  if (v === null) return false;
  if (d.operateur === "vrai") return v === true;
  if (typeof v === "boolean") return d.operateur === "==" ? v === (d.valeur === 1) : false;
  if (typeof d.valeur !== "number") return false;
  switch (d.operateur) {
    case ">=": return v >= d.valeur;
    case "<=": return v <= d.valeur;
    case "==": return v === d.valeur;
  }
}

/**
 * Le texte d'un macaron, ses gabarits remplis.
 *
 * Trois seulement, et ce sont les trois qui font un macaron *situationnel*
 * plutôt qu'une étiquette : le compte d'une série, celui d'en face, et l'écart
 * qui vient de se jouer. Un gabarit inconnu reste tel quel — visible, donc
 * corrigible, plutôt que silencieusement vidé.
 */
export function remplirTexte(gabarit: string, ctx: ContexteMacaron): string {
  const ecart = valeurDe("ecartTempsMs", ctx);
  return gabarit
    .replaceAll("{serie}", String(ctx.serie))
    .replaceAll("{serieAdverse}", String(ctx.serieAdverse))
    .replaceAll("{ecart}", ecart === null ? "—" : `${Math.round(Number(ecart) / 100) / 10} s`);
}

// ---------------------------------------------------------------------------
// Ce que le Banc affiche
// ---------------------------------------------------------------------------

/**
 * Le libellé et la nature de chaque variable, pour le constructeur du Banc.
 *
 * Ici plutôt que dans le composant : la liste des variables et la façon de les
 * nommer sont la même connaissance, et deux exemplaires auraient divergé au
 * premier ajout.
 */
export const VARIABLES: Record<VariableMacaron, { label: string; nature: "nombre" | "oui-non"; unite?: string }> = {
  serie: { label: "la série de ce joueur", nature: "nombre" },
  serieAdverse: { label: "la série d'en face", nature: "nombre" },
  ecartTempsMs: { label: "l'écart de temps", nature: "nombre", unite: " ms" },
  certitude: { label: "la certitude annoncée", nature: "nombre" },
  certitudeAdverse: { label: "la certitude d'en face", nature: "nombre" },
  ecartCertitude: { label: "l'écart de certitude", nature: "nombre", unite: " crans" },
  juste: { label: "ce joueur a juste", nature: "oui-non" },
  toutFaux: { label: "les deux se trompent", nature: "oui-non" },
  toutJuste: { label: "les deux ont juste", nature: "oui-non" },
  changementDeTete: { label: "la tête du duel change", nature: "oui-non" },
  pariPerdu: { label: "un pari haut s'effondre", nature: "oui-non" },
  derniereQuestion: { label: "c'est la dernière question", nature: "oui-non" },
};

/** La condition dite en français, telle qu'elle s'affiche sous le constructeur. */
export function phraseDuDeclencheur(d: DeclencheurDef): string {
  const v = VARIABLES[d.variable];
  if (!v) return "";
  if (v.nature === "oui-non" || d.operateur === "vrai") return `quand ${v.label}`;
  const mot = { ">=": "atteint", "<=": "ne dépasse pas", "==": "vaut" }[d.operateur] ?? d.operateur;
  return `quand ${v.label} ${mot} ${d.valeur ?? 0}${v.unite ?? ""}`;
}
