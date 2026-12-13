"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { nouveautesDeLAlbumAction } from "@/app/actions";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { PeauDAutocollant } from "@/components/multi/reveal-pieces";
import { CATALOGUE } from "@/lib/album/catalogue";
import { NAV_FORWARD } from "@/lib/nav/transition";
import type { Rarete } from "@/lib/reveal/rarete";

/**
 * « Pour ton album : +4 », sous le titre du classement : ce que la partie a
 * ajouté à l'album d'autocollants, et ses cases nouvelles en tête — la
 * maquette de Pierre, le 30 octobre 2026.
 *
 * Demandé une fois arrivé au classement, et non porté par l'état de la
 * partie : l'album se recalcule de toutes les parties (lib/album/lire.ts), et
 * le classement n'a pas à l'attendre. Rien reçu, rien d'affiché.
 */
export function BandeauDeLAlbum({ partieId, lienVersLAlbum }: { partieId: string; lienVersLAlbum: boolean }) {
  const t = useT();
  const b = t.collection.album.bandeau;
  const [gains, setGains] = useState<{ titre: string; rarete: Rarete; nouveau: boolean }[] | null>(null);

  useEffect(() => {
    let vivant = true;
    nouveautesDeLAlbumAction(partieId)
      .then((g) => {
        if (vivant) setGains(g);
      })
      .catch(() => {});
    return () => {
      vivant = false;
    };
  }, [partieId]);

  if (!gains || gains.length === 0) return null;
  const nouveaux = gains.filter((g) => g.nouveau).length;
  // Les nouvelles cases d'abord : c'est ce qui se fête.
  const montres = [...gains].sort((a, b) => Number(b.nouveau) - Number(a.nouveau)).slice(0, 4);

  return (
    <section
      aria-label={b.titre}
      data-bandeau-album={gains.length}
      className="ui-arrivee mx-auto mb-8 flex w-full flex-wrap items-center justify-center gap-x-6 gap-y-4 rounded-3xl border-[3px] px-5 py-4"
      style={{ borderColor: "var(--candy-p1)", background: "color-mix(in srgb, var(--candy-p1) 14%, var(--card))" }}
    >
      <div className="flex flex-col items-center sm:items-start">
        <p className="text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.18em]" style={{ color: "var(--candy-p1)" }}>
          {b.titre}
        </p>
        <p className="candy-title text-4xl leading-none">+{gains.length}</p>
        {nouveaux > 0 && (
          <p className="text-xs font-bold text-muted-foreground">
            {b.dontNouvelles(nouveaux)}
          </p>
        )}
      </div>
      <ul className="flex flex-wrap items-center justify-center gap-4">
        {montres.map((g, i) => (
          <li key={`${g.titre}-${g.rarete}-${i}`} className="album-autocollant relative" style={{ transform: `rotate(${i % 2 ? 3 : -3}deg)` }}>
            <PeauDAutocollant
              a={{ titre: g.titre, sous: CATALOGUE.find((c) => c.titre === g.titre)?.sous ?? "", rarete: g.rarete }}
              data={false}
            />
            {g.nouveau && (
              <span
                className="absolute -right-3 -top-3 rounded-full px-2 py-0.5 text-[calc(0.65rem*var(--echelle-texte,1))] font-black"
                style={{ background: "var(--candy-p2)", color: "var(--candy-ink)", transform: "rotate(6deg)" }}
              >
                {b.nouveau}
              </span>
            )}
          </li>
        ))}
      </ul>
      {lienVersLAlbum && <Link
        href="/historique/album"
        transitionTypes={[NAV_FORWARD]}
        className="candy-btn px-4 py-2 text-sm"
        style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)", color: "#06232c" }}
      >
        {b.voir}
      </Link>}
    </section>
  );
}
