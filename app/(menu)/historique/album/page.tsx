import { nomDeMatiere } from "@/lib/i18n/matieres";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { ViewTransition } from "react";
import { AlbumDAutocollants } from "@/components/album/album";
import { albumDe, succesDe } from "@/lib/album/catalogue";
import { lireAutocollantsGagnes } from "@/lib/album/lire";
import { isDemoUsername } from "@/lib/auth/demo";
import { getSessionUsername } from "@/lib/auth/session";
import { navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";

/**
 * L'onglet Album de l'Historique : les autocollants reçus, et les succès —
 * voir lib/album/catalogue.ts. Pierre, le 30 octobre 2026.
 */
export default async function AlbumPage() {
  const username = await getSessionUsername();
  if (!username) return null; // proxy.ts garantit déjà une session

  const [langue, t] = await Promise.all([langueDeLaRequete(), traductions()]);
  const [gagnes, themes] = await Promise.all([
    lireAutocollantsGagnes(username),
    // Un compte de démonstration ne lit jamais le corpus, pas même la liste des matières.
    isDemoUsername(username) ? Promise.resolve([]) : listQuizThemes(),
  ]);

  return (
    <ViewTransition {...navTransition}>
      <section aria-labelledby="titre-de-l-album">
        <h2 id="titre-de-l-album" className="sr-only">
          {t.collection.album.titre}
        </h2>
        <AlbumDAutocollants album={albumDe(gagnes)} succes={succesDe(gagnes)} noms={Object.fromEntries(themes.map((t) => [t.slug, nomDeMatiere(t.slug, t.name, langue)]))} />
      </section>
    </ViewTransition>
  );
}
