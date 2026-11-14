"use client";

import { useEffect, useState } from "react";
import { brouillerReseau, EVENEMENT_RESEAU, RESEAU_NORMAL, type ReglageReseau, reseauMemorise } from "@/lib/debug/reseau";

/**
 * De quoi voir le jeu se comporter mal, sans débrancher le Wi-Fi.
 *
 * Le sondage ralentit, une bande prévient, la reprise est automatique — trois
 * comportements écrits sans qu'on puisse les regarder autrement qu'en coupant
 * vraiment la connexion, ce qu'on ne fait qu'une fois. Ici, trois curseurs et
 * on va jouer.
 *
 * Le brouillage suit l'onglet : il est retenu pour lui et réinstallé à
 * chaque page (voir reseauMemorise), jusqu'à ce qu'on le remette à
 * « Normal » — ici, ou depuis la bande qui le signale partout.
 */
const PRESETS: { label: string; quoi: string; reglage: ReglageReseau }[] = [
  { label: "Normal", quoi: "Rien n'est touché.", reglage: RESEAU_NORMAL },
  { label: "3G", quoi: "300 ms de latence, quelques pertes.", reglage: { latenceMs: 300, perte: 0.05, coupe: false } },
  { label: "Mauvais", quoi: "800 ms, une requête sur cinq perdue.", reglage: { latenceMs: 800, perte: 0.2, coupe: false } },
  { label: "Coupé", quoi: "Plus rien ne passe — la bande doit apparaître.", reglage: { latenceMs: 0, perte: 0, coupe: true } },
];

export function ReseauPanel() {
  const [reglage, setReglageLocal] = useState<ReglageReseau>(RESEAU_NORMAL);
  // Le réglage retenu pour l'onglet, relu au montage et quand la bande le
  // rétablit — l'écran ne ment pas sur ce qui est en place.
  useEffect(() => {
    const relire = () => setReglageLocal(reseauMemorise());
    relire();
    window.addEventListener(EVENEMENT_RESEAU, relire);
    return () => window.removeEventListener(EVENEMENT_RESEAU, relire);
  }, []);
  const setReglage = (r: ReglageReseau) => {
    setReglageLocal(r);
    brouillerReseau(r);
  };

  const actif = reglage.coupe || reglage.latenceMs > 0 || reglage.perte > 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => setReglage(p.reglage)}
            title={p.quoi}
            className="candy-btn px-4 py-2 text-sm"
            style={
              JSON.stringify(reglage) === JSON.stringify(p.reglage)
                ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
                : { background: "var(--card)", borderColor: "var(--border)" }
            }
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-muted-foreground">
            Latence : <span className="font-black tabular-nums">{reglage.latenceMs} ms</span>
          </span>
          <input
            type="range"
            min={0}
            max={3000}
            step={50}
            value={reglage.latenceMs}
            onChange={(e) => setReglage({ ...reglage, latenceMs: Number(e.target.value), coupe: false })}
            className="accent-[var(--candy-p1)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs text-muted-foreground">
            Pertes : <span className="font-black tabular-nums">{Math.round(reglage.perte * 100)} %</span>
          </span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={Math.round(reglage.perte * 100)}
            onChange={(e) => setReglage({ ...reglage, perte: Number(e.target.value) / 100, coupe: false })}
            className="accent-[var(--candy-lose)]"
          />
        </label>
      </div>

      <p className="text-xs text-muted-foreground">
        Ne touche que les appels au serveur de jeu (<code>/api/</code>) : la page, ses polices et sa musique
        continuent de charger normalement. Le brouillage suit cet onglet d&apos;une page à l&apos;autre, rechargement
        compris, jusqu&apos;à ce qu&apos;on revienne à « Normal » — ici, ou depuis la bande qui le signale.
      </p>

      {actif && (
        <p className="duel-pulse text-sm font-black" style={{ color: "var(--candy-lose-texte)" }}>
          ⚠ Réseau brouillé. Ouvre une partie depuis cet onglet pour l&apos;observer.
        </p>
      )}
    </div>
  );
}
