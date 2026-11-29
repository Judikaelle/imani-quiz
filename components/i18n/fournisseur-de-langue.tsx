"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import type { Dictionnaire } from "@/lib/i18n/fr";
import type { Langue } from "@/lib/i18n/langues";

type Valeur = { langue: Langue; t: Dictionnaire };

const Contexte = createContext<Valeur | null>(null);

/**
 * Le serveur ne passe que le code de la langue : un dictionnaire porte des
 * fonctions, qui ne traversent pas la frontière serveur → client.
 */
export function FournisseurDeLangue({ langue, children }: { langue: Langue; children: ReactNode }) {
  const valeur = useMemo(() => ({ langue, t: dictionnaire(langue) }), [langue]);
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

function useValeur(): Valeur {
  const v = useContext(Contexte);
  if (!v) throw new Error("useLangue/useT hors d'un FournisseurDeLangue");
  return v;
}

export const useLangue = (): Langue => useValeur().langue;
export const useT = (): Dictionnaire => useValeur().t;
