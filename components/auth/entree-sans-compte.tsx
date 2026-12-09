"use client";

import { useRef, useState, useTransition } from "react";
import { entrerSansCompte } from "@/app/login/actions";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { AvisDEchec } from "@/components/ui/avis-d-echec";

/**
 * Jouer sans compte : un pseudo, et la session d'invité (9 décembre 2026).
 *
 * Ce qu'on voit d'abord en arrivant de l'accueil public, où « Jouer » mène
 * ici : l'inscription n'existe pas encore, et un écran qui ne proposait
 * qu'identifiant et mot de passe renvoyait tout visiteur d'où il venait.
 *
 * Pas de placeholder : l'étiquette reste visible, comme sur le formulaire de
 * connexion — et « Ton pseudo » en placeholder y désigne déjà le champ du
 * compte de démonstration, que les parcours remplissent par lui.
 */
export function EntreeSansCompte({ next }: { next: string }) {
  const t = useT();
  const s = t.connexion.sansCompte;
  const [pseudo, setPseudo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const champ = useRef<HTMLInputElement>(null);

  const submit = () => {
    if (pending) return;
    if (!pseudo.trim()) {
      setError(t.connexion.manque.prenom);
      champ.current?.focus();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await entrerSansCompte(pseudo.trim(), next);
      if (result?.error) setError(t.connexion.erreurs[result.error]);
    });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="flex w-full flex-col gap-3"
    >
      <label htmlFor="pseudo-d-invite" className="text-sm font-black">
        {t.connexion.pseudo}
      </label>
      <p id="consigne-d-invite" className="-mt-2 text-xs text-muted-foreground">
        {s.texte}
      </p>
      <input
        ref={champ}
        id="pseudo-d-invite"
        autoFocus
        aria-describedby="consigne-d-invite"
        value={pseudo}
        onChange={(e) => setPseudo(e.target.value)}
        maxLength={24}
        autoComplete="nickname"
        className="rounded-2xl border-[3px] border-foreground/15 bg-card px-4 py-3 text-base font-semibold outline-none transition focus:border-foreground/35"
      />
      <AvisDEchec texte={error} className="text-sm" />
      <button
        type="submit"
        disabled={pending}
        className="candy-btn px-4 py-3 text-lg disabled:opacity-50"
        style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}
      >
        🎮 {pending ? s.enCours : s.jouer}
      </button>
    </form>
  );
}
