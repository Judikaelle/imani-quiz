import type { Dictionnaire } from "@/lib/i18n/fr";

type Fiche = { titre: string; sous: string; comment: string };

/**
 * Un autocollant dans la langue de qui lit. La base garde son titre français :
 * c'est lui qui sert de clé. Un titre que le dictionnaire ne connaît pas reste
 * tel quel, avec la légende qu'on lui donne.
 */
export function ficheTraduite(t: Dictionnaire, titre: string, sous = "", comment = ""): Fiche {
  const connue = (t.collection.catalogue as Record<string, Fiche | undefined>)[titre];
  return connue ?? { titre, sous, comment };
}

/** Le titre d'un autocollant dans la langue de qui lit — lui-même s'il est inconnu. */
export const titreDAutocollant = (t: Dictionnaire, titre: string): string => ficheTraduite(t, titre).titre;
