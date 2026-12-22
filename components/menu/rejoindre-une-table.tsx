"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { rejoindrePartieAction } from "@/app/multi/actions";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { NAV_FORWARD } from "@/lib/nav/transition";

/**
 * Rejoindre une table, depuis Jouer : un seul champ, quel que soit le mode.
 *
 * Le champ vivait derrière « J'ai un code », sur chaque écran de
 * configuration ; ils se sont fondus dans le salon le 30 octobre 2026, et le
 * code se tape désormais avant de choisir un mode — on ne sait pas toujours
 * à quoi l'on est invité. Il trouve la table d'une partie rapide, de Playoffs
 * ou d'une royale (lib/multi/rejoindre.ts).
 *
 * Sans code, rien : « Rejoindre » d'un champ vide asseyait dans le dernier
 * salon qui attendait. Depuis que Multijoueur ouvre un salon d'emblée, les
 * salons ouverts par curiosité se comptent par dizaines, et l'on y serait
 * tombé.
 */
export function RejoindreUneTable() {
  const router = useRouter();
  const t = useT();
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const rejoindre = () => {
    if (!code.trim()) return;
    setErreur(null);
    startTransition(async () => {
      const r = await rejoindrePartieAction(code);
      // Une partie en cours devant une télé : sa page d'invitation attend la suivante.
      if ("error" in r && r.error === "en-cours") {
        router.push(`/rejoindre/${encodeURIComponent(code.trim())}`, { transitionTypes: [NAV_FORWARD] });
        return;
      }
      if ("error" in r) {
        setErreur(r.error === "full" ? t.menu.rejoindre.complete : t.menu.rejoindre.introuvable);
        return;
      }
      router.push(r.ou, { transitionTypes: [NAV_FORWARD] });
    });
  };

  return (
    <section aria-labelledby="titre-rejoindre" className="candy-card flex w-full max-w-md flex-col gap-4 p-6">
      <div className="flex flex-col gap-1">
        <p className="text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.3em] text-muted-foreground">{t.menu.rejoindre.surtitre}</p>
        <h2 id="titre-rejoindre" className="candy-title text-4xl leading-none" style={{ color: "var(--candy-p2)" }}>
          {t.menu.rejoindre.titre}
        </h2>
      </div>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          rejoindre();
        }}
      >
        <label htmlFor="code-de-la-table" className="text-sm font-black">
          {t.menu.rejoindre.code}
        </label>
        {/* `size` : sans lui, le champ réclame vingt caractères de large, et à
            200 % il élargissait l'écran Jouer d'un téléphone. */}
        <div className="flex flex-wrap gap-3">
          <input
            id="code-de-la-table"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder={t.menu.rejoindre.modeleDeCode}
            maxLength={5}
            size={5}
            autoComplete="off"
            className="min-w-0 flex-1 rounded-2xl border-[3px] border-foreground/15 bg-card px-3 py-3 text-center font-mono text-2xl font-black tracking-[0.3em] outline-none transition placeholder:text-border focus:border-foreground/35"
          />
          <button
            type="submit"
            disabled={pending || !code.trim()}
            className="candy-btn px-5 py-3 text-base disabled:opacity-50"
            style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)", color: "#06232c" }}
          >
            {t.menu.rejoindre.titre}
          </button>
        </div>
      </form>
      {erreur ? (
        <p role="alert" className="text-xs font-bold" style={{ color: "var(--candy-lose-texte)" }}>
          {erreur}
        </p>
      ) : (
        <p className="text-xs font-bold text-muted-foreground">{t.menu.rejoindre.aide}</p>
      )}
    </section>
  );
}
