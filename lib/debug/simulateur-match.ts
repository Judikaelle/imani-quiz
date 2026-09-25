import { deciderIssueDuMatch, type IssueDuMatch } from "@/lib/duel/match-format";

/**
 * Le déroulé d'un match que le simulateur de Playoffs affiche.
 *
 * Le simulateur jouait toutes les manches qu'on lui donnait, même après que
 * le match était décidé : un BO3 mené 2-0 montrait une manche 3, que le
 * serveur ne crée jamais. Et comme toutes les manches étaient toujours
 * jouées, l'état « match en cours » annoncé à l'écran ne pouvait jamais
 * s'afficher. Ici, le match s'arrête comme sur le serveur — au premier
 * verdict — ou à la première manche laissée « non jouée ».
 *
 * Pur, sans React : le verdict vient de deciderIssueDuMatch, celui du serveur.
 */
export type IssueSimulee = "moi" | "adversaire" | "nul" | "non-jouee";

export function deroulerMatch(
  issues: IssueSimulee[],
  maxRounds: number,
): { jouees: Exclude<IssueSimulee, "non-jouee">[]; verdict: IssueDuMatch } {
  const jouees: Exclude<IssueSimulee, "non-jouee">[] = [];
  for (const issue of issues.slice(0, maxRounds)) {
    if (issue === "non-jouee") break;
    jouees.push(issue);
    const verdict = deciderIssueDuMatch(
      jouees.filter((i) => i === "moi").length,
      jouees.filter((i) => i === "adversaire").length,
      jouees.length,
      maxRounds,
    );
    if (verdict) return { jouees, verdict };
  }
  return { jouees, verdict: null };
}
