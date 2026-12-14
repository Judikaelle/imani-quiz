"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { BOUTON } from "./coque";

/** Relit la page côté serveur, sans la recharger. */
export function Actualiser() {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  return (
    <button type="button" disabled={enCours} onClick={() => demarrer(() => router.refresh())} className={BOUTON}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true" className={`size-3.5 ${enCours ? "animate-spin" : ""}`}>
        <path d="M4 12a8 8 0 0114-5.3L20 9M20 4v5h-5M20 12a8 8 0 01-14 5.3L4 15m0 5v-5h5" />
      </svg>
      {enCours ? "Actualisation…" : "Actualiser"}
    </button>
  );
}
