"use client";

import type { ReactNode } from "react";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { FigureDuJoueur } from "@/components/figure/figure";
import type { LigneDeRecap } from "@/lib/multi/etat";
import type { Autocollant as DonneesDAutocollant } from "@/lib/multi/reveal";
import { CONFIDENCE_OPTIONS } from "@/lib/quiz/confidence";
import { fr } from "@/lib/i18n/fr";
import { ficheTraduite, titreDAutocollant } from "@/lib/album/traduire";
import { type Langue, separateurDecimal } from "@/lib/i18n/langues";
import { REGLAGE_ACTIF } from "@/lib/reveal/reglage";
import { Pelable } from "@/components/stickers/pelable";
import { useConnu } from "@/components/stickers/planche";

/**
 * Les pièces du projecteur à plusieurs, communes à toutes ses formes — la
 * foule (reveal-multi.tsx) comme les petites tables (reveal-petites-tables.tsx).
 */

/**
 * Un autocollant, collé sur quelque chose — sa rareté et son vinyle compris.
 *
 * Il se décolle à la souris, et ne s'en va que comme ça : quand ce sur quoi
 * il est collé quitte l'écran (la scène change, la question passe), il s'en
 * détache et va se ranger dans une marge de l'écran (lib/stickers/planche.ts,
 * lib/stickers/marges.ts).
 *
 * Il se pose au centre du créneau que sa carte lui réserve (voir Creneau),
 * à la taille `echelle` : il ne recouvre plus rien d'autre.
 *
 * `id` le suit de scène en scène : décollé ou détaché, il n'est plus repeint
 * ici — sans quoi un écran qui redessine la scène le ressusciterait, ou le
 * doublerait.
 */
export function Autocollant({ id, a, penche, echelle }: { id: string; a: DonneesDAutocollant; penche: string; echelle: number }) {
  const t = useT();
  const parti = useConnu(id);
  if (parti) return null;
  const vinyle = REGLAGE_ACTIF.stickers.vinyle;
  const peau = <PeauDAutocollant a={a} />;
  // Détaché, il garde son inclinaison : c'est la place, et non la peau, qui la portait.
  return (
    <span className="multi-autocollant__place" style={{ ["--penche" as string]: penche, ["--echelle" as string]: echelle }}>
      <Pelable
        libelle={titreDAutocollant(t, a.titre)}
        dos={vinyle === "transparent" ? "envers" : "papier"}
        marge={4.8}
        persistant={{ id, rendu: <span className="block" style={{ transform: `rotate(${penche})` }}>{peau}</span> }}
      >
        {peau}
      </Pelable>
    </span>
  );
}

/**
 * Ce qu'on voit d'un autocollant : son vinyle, sa rareté, son titre et sa
 * légende — sans geste ni place. Le projecteur le colle ; l'album d'autocollants
 * (components/album/) le montre tel qu'il a été reçu.
 */
export function PeauDAutocollant({ a, data = true }: { a: DonneesDAutocollant; data?: boolean }) {
  const t = useT();
  const vinyle = REGLAGE_ACTIF.stickers.vinyle;
  const fiche = ficheTraduite(t, a.titre, a.sous);
  // La légende fixe du catalogue se traduit ; celle qui porte un nombre se refait ici.
  const souvent = (fr.collection.catalogue as Record<string, { sous: string } | undefined>)[a.titre]?.sous === a.sous;
  const troupeau = /^(\d+) au même endroit, à tort$/.exec(a.sous);
  const places = /^([+−-]?\d+) places$/.exec(a.sous);
  const sous = souvent ? fiche.sous : troupeau ? t.multi.autocollants.troupeau(troupeau[1]) : places ? t.multi.autocollants.places(places[1]) : a.sous;
  return (
    <span
      className={`multi-autocollant candy-sticker-peau sticker--${a.rarete} sticker--vinyle-${vinyle}`}
      data-sticker={data ? a.titre : undefined}
    >
      {vinyle === "transparent" && <span className="sticker-brillance" aria-hidden="true" />}
      {a.rarete !== "commune" && (
        <span className="sticker-reflet" aria-hidden="true">
          <span className="sticker-reflet__fx" />
          <span className="sticker-reflet__lueur" />
        </span>
      )}
      <span className="multi-autocollant__titre">{fiche.titre}</span>
      <span className="multi-autocollant__sous">{sous}</span>
    </span>
  );
}

/**
 * La place qu'une carte réserve à son autocollant, à côté de ce qu'elle dit
 * et non par-dessus. Posée dès que la carte sait qu'elle en aura un : il y
 * arrive plus tard, et rien ne bouge quand il arrive.
 */
export function Creneau({ largeur, children }: { largeur: string; children: ReactNode }) {
  return (
    <span className="multi-autocollant__creneau" style={{ width: largeur }} data-creneau="">
      {children}
    </span>
  );
}

export function Figure({ avatar, joueur, taille = "size-10 text-xl" }: { avatar: string | null; joueur: string; taille?: string }) {
  return (
    <span className={`multi-jeton__fig inline-grid shrink-0 place-items-center rounded-full border-[3px] border-foreground/15 bg-card ${taille}`}>
      <FigureDuJoueur avatar={avatar} joueur={joueur} className="size-[1.3em]" />
    </span>
  );
}

export const emojiDe = (c: string | null | undefined) => CONFIDENCE_OPTIONS.find((o) => o.value === c)?.emoji ?? "";
/** Sans défaut : un appel qui les oubliait restait en français (l'arène). */
export const libelleDe = (c: string | null | undefined, certitudes: Record<string, string>, sans: string) =>
  CONFIDENCE_OPTIONS.find((o) => o.value === c) ? (certitudes[c as string] ?? sans) : sans;
export const secondes = (ms: number, langue: Langue = "fr") => `${(ms / 1000).toFixed(1).replace(".", separateurDecimal(langue))} s`;
export const signe = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "±0");

/**
 * Les propositions de la question, dans leur ordre, plus ce qu'on a tapé
 * ailleurs en texte libre — chaque réponse donnée doit avoir sa tuile.
 */
export function tuilesDe(ligne: LigneDeRecap): string[] {
  const tuiles = [...(ligne.choices ?? [])];
  for (const r of Object.values(ligne.reponses)) {
    if (r?.choice && !tuiles.includes(r.choice)) tuiles.push(r.choice);
  }
  if (!tuiles.includes(ligne.answer)) tuiles.push(ligne.answer);
  return tuiles;
}
