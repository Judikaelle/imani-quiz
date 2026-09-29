"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Le détail de fin de partie, réclamé UNE fois — et reçu même quand il arrive
 * lentement.
 *
 * Il ne change plus une fois la partie finie, et il pèse lourd (91 % de l'état
 * d'un duel) : le sondage ne le porte donc pas, on le demande au moment où la
 * partie se termine, et on le garde. Le duel et le Multijoueur le faisaient
 * chacun de leur côté, avec le même défaut.
 *
 * LE DÉFAUT. L'effet qui le demandait avait l'état du sondage en dépendance —
 * c'est lui qui rythme les reprises après un échec — et posait, dans son
 * nettoyage, un drapeau « vivant » à faux. Or le sondage change cet état
 * chaque seconde : chaque tour nettoyait l'effet, et une réponse arrivée plus
 * d'une seconde après sa demande était JETÉE à l'arrivée, puis redemandée, puis
 * jetée encore. Sur une connexion lente, l'écran de fin restait en chargement
 * pour toujours. Le parcours de la question longue (e2e/erreurs.spec.ts)
 * retarde ces résultats de trois secondes pour le garder.
 *
 * Désormais seule la fin du composant ignore une réponse, pas le tour de
 * sondage suivant ; et une réponse n'est gardée que pour l'adresse qui l'a
 * demandée, au cas où le même composant servirait une autre partie.
 *
 * `extraire` rend la part utile de la réponse, ou `null` si elle n'en porte
 * pas — auquel cas la demande repartira au tour suivant, plutôt que de fermer
 * la porte sur un détail qui ne viendrait jamais.
 */
export function useResultatsDeFin<T>(
  url: string,
  fini: boolean,
  /** Ce qui rythme les reprises : l'état du sondage, qui change à chaque tour. */
  reprise: unknown,
  extraire: (recu: unknown) => T | null,
): T | null {
  const [recu, setRecu] = useState<{ url: string; valeur: T } | null>(null);
  const valeur = recu && recu.url === url ? recu.valeur : null;

  // L'adresse dont une demande est en vol : une à la fois, puisque le sondage
  // relance l'effet chaque seconde.
  const enVol = useRef<string | null>(null);
  const courante = useRef(url);
  const monte = useRef(true);
  const extraireRef = useRef(extraire);

  useEffect(() => {
    courante.current = url;
    extraireRef.current = extraire;
  });

  useEffect(() => {
    monte.current = true;
    return () => {
      monte.current = false;
    };
  }, []);

  useEffect(() => {
    if (!fini || valeur !== null || enVol.current === url) return;
    enVol.current = url;
    // `no-store` : cette réponse dépend de l'instant, et une réponse gardée
    // d'avant la fin de partie ne porterait aucun résultat.
    fetch(url, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: unknown) => {
        const extrait = json ? extraireRef.current(json) : null;
        if (extrait !== null && monte.current && courante.current === url) setRecu({ url, valeur: extrait });
      })
      .catch(() => {
        // Le sondage continue ; le prochain tour redemandera.
      })
      .finally(() => {
        if (enVol.current === url) enVol.current = null;
      });
  }, [fini, valeur, url, reprise]);

  return valeur;
}
