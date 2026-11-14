"use client";

import { useState, useTransition } from "react";
import { login } from "@/app/login/actions";
import { DEMO_LOGIN_USERNAME } from "@/lib/auth/demo";

const inputClass =
  "rounded-2xl border-[3px] border-foreground/15 bg-card px-4 py-3 text-base font-semibold outline-none transition focus:border-foreground/35";

export function LoginForm({ next }: { next: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isDemo = username.trim().toLowerCase() === DEMO_LOGIN_USERNAME;

  const submit = () => {
    if (!username.trim() || !password || (isDemo && !displayName.trim())) return;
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
      <input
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
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Mot de passe"
        autoComplete="current-password"
        className={inputClass}
      />
      {isDemo && (
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Ton prénom (affiché à ton adversaire)"
          maxLength={24}
          className={`${inputClass} ui-arrivee`}
        />
      )}
      {error && <p className="text-sm text-red-500">{error}</p>}
      <button
        type="submit"
        disabled={pending || !username.trim() || !password || (isDemo && !displayName.trim())}
        className="candy-btn px-4 py-3 text-base text-[var(--candy-ink)] disabled:opacity-50"
        style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
      >
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
