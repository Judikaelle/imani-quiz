"use client";

import { useSyncExternalStore } from "react";
import { useLangue } from "@/components/i18n/fournisseur-de-langue";
import { dateLisible, FUSEAU_DU_SERVEUR } from "@/lib/heure-locale";

/** Rien à écouter : le fuseau d'un navigateur ne change pas en cours de visite. */
const immobile = () => () => {};

/**
 * Une date dans le fuseau de qui la lit — voir lib/heure-locale.ts.
 *
 * `useSyncExternalStore` plutôt qu'un effet : le rendu serveur et
 * l'hydratation lisent la version de Paris, puis React réécrit d'un seul geste
 * dans le fuseau du navigateur, sans erreur d'hydratation.
 */
export function DateLocale({ ms, options }: { ms: number; options: Intl.DateTimeFormatOptions }) {
  const langue = useLangue();
  const texte = useSyncExternalStore(
    immobile,
    () => dateLisible(ms, options, undefined, langue),
    () => dateLisible(ms, options, FUSEAU_DU_SERVEUR, langue),
  );
  return <time dateTime={new Date(ms).toISOString()}>{texte}</time>;
}
