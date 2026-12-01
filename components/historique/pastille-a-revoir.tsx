import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { traductions } from "@/lib/i18n/serveur";
import { listDuelMistakes } from "@/lib/duel/history";

/**
 * Le nombre d'erreurs encore à revoir, sur l'onglet Questions — le même
 * que son filtre « À revoir ».
 *
 * Le seul nombre des onglets qui dise quelque chose : celui des parties
 * redirait la puce « Tout » juste dessous, et le total des erreurs ne fait
 * que grossir ; celui-ci baisse quand on rattrape. Pierre, le 30 octobre
 * 2026. Plus rien à revoir, plus de pastille.
 *
 * Elle arrive après les onglets, sous un Suspense : on ne fait pas attendre
 * l'Historique pour un chiffre. Un compte de démonstration n'en a pas — il ne
 * lit pas le corpus, et l'onglet Parties, où elle s'affiche aussi, non plus.
 */
export async function PastilleARevoir() {
  const username = await getSessionUsername();
  if (!username || isDemoUsername(username)) return null;
  const aRevoir = (await listDuelMistakes(username)).filter((m) => !m.recovered).length;
  if (aRevoir === 0) return null;
  const t = await traductions();
  return (
    <span
      className="ml-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[var(--candy-lose)] px-1.5 text-xs font-black text-[var(--candy-ink)] group-aria-[current=page]:bg-[var(--candy-ink)] group-aria-[current=page]:text-[var(--candy-ink)]"
      data-a-revoir={aRevoir}
    >
      {aRevoir}
      <span className="sr-only"> {t.collection.historique.aRevoir}</span>
    </span>
  );
}
