"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Toutes les trois secondes : la télé relance quand la table a fini de rire. */
const RELECTURE_MS = 3000;

/**
 * Quand on arrive en retard devant une télé (lib/multi/salle.ts, `en-cours`), la
 * page d'invitation se relit jusqu'à ce que « Rejouer » ouvre la partie
 * suivante — le même lien y mène alors, et y fait asseoir.
 */
export function AttendreLaSuivante() {
  const router = useRouter();
  useEffect(() => {
    const id = window.setInterval(() => router.refresh(), RELECTURE_MS);
    return () => window.clearInterval(id);
  }, [router]);
  return <span aria-hidden="true" className="duel-pulse text-4xl">⏳</span>;
}
