import { nomDeMatiere } from "@/lib/i18n/matieres";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { ViewTransition } from "react";
import { ListeDesParties } from "@/components/historique/liste-des-parties";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";
import { libelleDesMatieres } from "@/lib/quiz/matieres";
import { listQuizThemes } from "@/lib/quiz/queries";
import { listerSeances } from "@/lib/solo/queries";
import { historiqueDe } from "@/lib/stats/historique";
import { lireMatchsJoues } from "@/lib/stats/matchs-joues";
import { listerResultats } from "@/lib/stats/resultats";

/**
 * L'onglet Parties, celui qui s'ouvre : tout ce qu'on a joué, les Playoffs et
 * les séances d'Entraînement compris — voir lib/stats/historique.ts.
 *
 * La liste vivait au pied des Statistiques, sous les courbes ; c'est elle,
 * l'historique, et les statistiques en sont la lecture.
 */
export default async function HistoriquePage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  const [langue, t] = await Promise.all([langueDeLaRequete(), traductions()]);
  const [resultats, matchs, seances, themes] = await Promise.all([
    listerResultats(username),
    lireMatchsJoues(username),
    // Toutes, ou presque : l'écran Entraînement n'en montre que les six dernières.
    listerSeances(username, 500),
    // Un compte de démonstration ne lit jamais le corpus, pas même la liste des matières.
    isDemoUsername(username) ? Promise.resolve([]) : listQuizThemes(),
  ]);
  const nomDe = new Map(themes.map((t) => [t.slug, nomDeMatiere(t.slug, t.name, langue)]));
  const lignes = historiqueDe({ resultats, matchs, seances }, username, (theme) => libelleDesMatieres(theme, (slug) => nomDe.get(slug), t));

  return (
    <ViewTransition {...navTransition}>
      <section aria-labelledby="titre-des-parties">
        <h2 id="titre-des-parties" className="sr-only">
          {t.collection.parties.titre}
        </h2>
        <ListeDesParties lignes={lignes} />
      </section>
    </ViewTransition>
  );
}
