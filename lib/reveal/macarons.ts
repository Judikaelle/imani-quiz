/**
 * Du catalogue aux macarons réellement collés à l'écran.
 *
 * Le catalogue décrit des macarons possibles ; cette fonction dit lesquels le
 * sont, de quel côté, avec quel texte. Elle est pure et vit dans lib/ — c'est
 * elle qui porte la règle, et le composant ne fait que la peindre. Le Banc
 * l'appelle avec un contexte fabriqué, le projecteur avec le vrai : les deux
 * voient donc exactement les mêmes macarons, ce qui est tout l'intérêt d'un
 * banc d'essai.
 */
import type { RevealGroup } from "@/lib/duel/reveal-script";
import { type ContexteMacaron, evaluerDeclencheur, remplirTexte } from "@/lib/reveal/declencheur";
import type { MacaronDef } from "@/lib/reveal/reglage";

export type CoteMacaron = "mien" | "sien";

export interface MacaronRendu {
  /**
   * Change quand le macaron a quelque chose de neuf à dire.
   *
   * Le texte en fait partie : « ×2 » qui devient « ×3 » doit rejouer son
   * arrivée, sinon la série grandit sans que rien ne bouge à l'écran. C'est
   * la raison d'être de l'ancien `id: serie-${serie}`, conservée ici.
   */
  cle: string;
  id: string;
  cote: CoteMacaron;
  emoji: string;
  texte: string;
  tone: string;
  x: number;
  y: number;
  rotation: number;
  delaiMs: number;
  animation: string;
}

/** Les deux contextes d'une question, du point de vue de qui regarde. */
export interface ContextesDuDuel {
  mien: ContexteMacaron;
  sien: ContexteMacaron;
}

function viseCeCote(cible: MacaronDef["cible"], cote: CoteMacaron, ctx: ContexteMacaron): boolean {
  switch (cible) {
    case "mien": return cote === "mien";
    case "sien": return cote === "sien";
    case "les-deux": return true;
    case "meneur": return ctx.meneur;
    case "traine": return !ctx.meneur;
  }
}

/**
 * Les macarons à coller, dans l'ordre du catalogue.
 *
 * `groupe` est le chapitre où en est le projecteur : un macaron ne paraît pas
 * avant le sien. `forcer` court-circuite cette attente — le Banc s'en sert
 * pour montrer un macaron qu'on est en train de placer, même si le curseur de
 * temps n'est pas encore arrivé à son chapitre.
 */
export function macaronsRendus(
  defs: MacaronDef[],
  ctx: ContextesDuDuel,
  groupe: RevealGroup,
  forcer?: (id: string) => boolean,
): MacaronRendu[] {
  const sortie: MacaronRendu[] = [];
  for (const def of defs) {
    const impose = forcer?.(def.id) === true;
    if (!impose && groupe < def.apparition.groupe) continue;
    for (const cote of ["mien", "sien"] as const) {
      const c = ctx[cote];
      if (!viseCeCote(def.cible, cote, c)) continue;
      if (!impose && !evaluerDeclencheur(def.quand, c)) continue;
      const texte = remplirTexte(def.texte, c);
      sortie.push({
        cle: `${def.id}:${cote}:${texte}`,
        id: def.id,
        cote,
        emoji: def.emoji,
        texte,
        tone: def.tone,
        // La colonne d'en face est le miroir de la sienne : une seule paire de
        // coordonnées à régler, et les deux côtés restent symétriques quoi
        // qu'on y fasse.
        x: cote === "mien" ? def.position.x : 100 - def.position.x,
        y: def.position.y,
        rotation: cote === "mien" ? def.position.rotation : -def.position.rotation,
        delaiMs: def.apparition.delaiMs,
        animation: def.apparition.animation,
      });
    }
  }
  return sortie;
}

/**
 * Un identifiant que le catalogue ne porte pas encore.
 *
 * « Dupliquer » ajoutait `-2` au nom d'origine : dupliquer deux fois le même
 * macaron donnait donc deux `serie-2`. Rien ne le disait — l'identifiant ne
 * s'affiche pas dans la liste — et les conséquences arrivaient plus tard,
 * ailleurs : deux clés React identiques, et le halo du Banc qui désignait les
 * deux macarons quand on en survolait un.
 *
 * On compte à partir de deux, parce que le premier n'a pas de numéro : la
 * copie de `serie` est `serie-2`, et la copie suivante `serie-3`.
 */
export function idUnique(pris: readonly string[], souhaite: string): string {
  const occupes = new Set(pris);
  if (!occupes.has(souhaite)) return souhaite;
  // Un identifiant déjà numéroté repart de sa racine, sinon les copies de
  // copies s'appellent `serie-2-2-2`.
  const racine = /^(.*)-\d+$/.exec(souhaite)?.[1] ?? souhaite;
  for (let n = 2; ; n++) {
    const essai = `${racine}-${n}`;
    if (!occupes.has(essai)) return essai;
  }
}
