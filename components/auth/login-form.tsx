"use client";

import { type RefObject, useRef, useState, useTransition } from "react";
import { login } from "@/app/login/actions";
import { AvisDEchec } from "@/components/ui/avis-d-echec";
import { type ChampDeConnexion, champManquant } from "@/lib/auth/champ-manquant";
import { DEMO_LOGIN_USERNAME } from "@/lib/auth/demo";

const inputClass =
  "rounded-2xl border-[3px] border-foreground/15 bg-card px-4 py-3 text-base font-semibold outline-none transition focus:border-foreground/35";
const labelClass = "text-sm font-black";

/**
 * L'écran de connexion.
 *
 * CHAQUE CHAMP A SON ÉTIQUETTE VISIBLE, comme « Rejoindre ». Ils n'avaient
 * qu'un placeholder, qui s'efface à la première lettre : une fois rempli,
 * plus rien ne disait ce que le champ contenait, et le prénom de
 * démonstration perdait sa consigne dès qu'on tapait (audit d'accessibilité
 * du 20 novembre 2026).
 *
 * ET « SE CONNECTER » RESTE ACTIF. Désactivé tant qu'un champ manquait, il
 * sortait de la tabulation et du curseur de la manette, Entrée ne faisait
 * rien, et rien ne disait pourquoi. Une soumission incomplète nomme
 * maintenant le champ manquant et y pose le focus (lib/auth/champ-manquant.ts).
 */
export function LoginForm({ next }: { next: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const identifiant = useRef<HTMLInputElement>(null);
  const motDePasse = useRef<HTMLInputElement>(null);
  const prenom = useRef<HTMLInputElement>(null);
  const champs: Record<ChampDeConnexion, RefObject<HTMLInputElement | null>> = {
    identifiant,
    "mot-de-passe": motDePasse,
    prenom,
  };

  const isDemo = username.trim().toLowerCase() === DEMO_LOGIN_USERNAME;

  const submit = () => {
    if (pending) return;
    const manque = champManquant({ username, password, isDemo, displayName });
    if (manque) {
      setError(manque.message);
      champs[manque.champ].current?.focus();
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await login(username.trim(), password, next, isDemo ? displayName.trim() : undefined);
      if (result?.error) setError(result.error);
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
      {/* Sans ces trois-là, un clavier de téléphone met une majuscule au
          premier caractère : on tape « tony », le champ écrit « Tony ». Le
          roster, lui, est en minuscules — et le jeu répondait « Identifiant
          ou mot de passe incorrect », ce qui envoie chercher l'erreur du côté
          du mot de passe. La connexion pardonne désormais la casse, mais le
          champ n'a aucune raison de se battre contre ce qu'on lui donne. */}
      <div className="flex flex-col gap-1">
        <label htmlFor="identifiant" className={labelClass}>
          Identifiant
        </label>
        <input
          ref={identifiant}
          id="identifiant"
          autoFocus
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Identifiant"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className={inputClass}
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="mot-de-passe" className={labelClass}>
          Mot de passe
        </label>
        <input
          ref={motDePasse}
          id="mot-de-passe"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mot de passe"
          autoComplete="current-password"
          className={inputClass}
        />
      </div>
      {isDemo && (
        <div className="ui-arrivee flex flex-col gap-1">
          <label htmlFor="prenom-de-demo" className={labelClass}>
            Ton pseudo
          </label>
          {/* La consigne reste écrite : en placeholder, elle s'effaçait à la
              première lettre. */}
          <p id="consigne-du-prenom" className="text-xs text-muted-foreground">
            C&apos;est lui qui s&apos;affiche aux autres pendant les parties.
          </p>
          <input
            ref={prenom}
            id="prenom-de-demo"
            aria-describedby="consigne-du-prenom"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Ton pseudo"
            maxLength={24}
            className={inputClass}
          />
        </div>
      )}
      <AvisDEchec texte={error} className="text-sm" />
      <button
        type="submit"
        disabled={pending}
        className="candy-btn px-4 py-3 text-base text-[var(--candy-ink)] disabled:opacity-50"
        style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
      >
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
