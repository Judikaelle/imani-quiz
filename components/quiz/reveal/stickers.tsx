"use client";

import type { MacaronRendu } from "@/lib/reveal/macarons";

/**
 * Les macarons, collés sur le projecteur.
 *
 * Un autocollant se colle et reste collé : celui de la série ne paraissait
 * qu'à l'instant où elle rapportait des points, c'est-à-dire une seconde par
 * question — de quoi le manquer, et surtout de quoi ne pas suivre ce qui se
 * suit justement d'une carte à l'autre. Il vit maintenant en permanence, tant
 * que la série tient.
 *
 * CE COMPOSANT NE DÉCIDE PLUS RIEN. Quels macarons se collent, de quel côté et
 * avec quel texte se calcule dans lib/reveal/macarons.ts, à partir du
 * catalogue du profil actif. Ici il ne reste que la peinture — c'est ce qui
 * permet au Banc d'afficher exactement ce que le joueur verra, en appelant la
 * même fonction avec un contexte fabriqué.
 *
 * La position vient du profil, en pourcentage du cadre. Le catalogue par
 * défaut les pose dans les marges, parce que la scène est déjà pleine et que
 * la place y est perdue : la colonne de contenu est centrée, et sur un écran
 * large il reste une bande de chaque côté. Rien n'interdit de les poser
 * ailleurs depuis le Banc — c'est un défaut, pas une loi.
 *
 * Masqués en dessous de 1280 px : sous cette largeur les bandes n'existent
 * plus, et un macaron par-dessus la scène volerait la place de ce qu'il
 * commente.
 */
export function CoucheDeMacarons({
  macarons,
  dans = "ecran",
  onSaisir,
  vise,
}: {
  macarons: MacaronRendu[];
  /**
   * « ecran » pour le jeu — plein cadre, et masqué sous 1280 px faute de
   * marges. « cadre » pour le Banc, qui le pose dans sa boîte d'aperçu et veut
   * le voir quelle que soit la largeur de la fenêtre.
   */
  dans?: "ecran" | "cadre";
  /** Le Banc seul : attraper un macaron pour le déplacer. */
  onSaisir?: (macaron: MacaronRendu, e: React.PointerEvent) => void;
  /** Le Banc seul : l'identifiant du macaron dont on survole les réglages. */
  vise?: string;
}) {
  if (macarons.length === 0) return null;
  const cadre = dans === "cadre";

  return (
    <div
      aria-hidden="true"
      className={cadre ? "absolute inset-0 z-20 overflow-hidden" : "pointer-events-none fixed inset-0 z-20 hidden xl:block"}
    >
      {macarons.map((m, i) => (
        // Deux enveloppes : l'inclinaison sur l'une, le balancement sur
        // l'autre. Une animation écrase la transformation de l'élément
        // qu'elle anime, et le macaron se serait redressé en se balançant.
        <span
          key={m.cle}
          className={`${m.animation} absolute block ${cadre ? "cursor-grab select-none active:cursor-grabbing" : ""}`}
          style={{
            left: `${m.x}%`,
            top: `${m.y}%`,
            transform: `translate(-50%, -50%) rotate(${m.rotation}deg)`,
            animationDelay: `${m.delaiMs}ms`,
            // Sans quoi le glisser sélectionne le texte de la scène au lieu
            // de déplacer le macaron, et le geste au doigt fait défiler la page.
            touchAction: cadre ? "none" : undefined,
          }}
          onPointerDown={onSaisir ? (e) => onSaisir(m, e) : undefined}
        >
          <span
            className={`duel-wobble flex flex-col items-center justify-center rounded-full border-[5px] px-2 text-center ${cadre ? "size-16" : "size-24"}${vise === m.id ? " banc-vise" : ""}`}
            style={{
              background: m.tone,
              borderColor: "rgba(255,255,255,0.9)",
              color: "var(--candy-ink)",
              boxShadow: "0 6px 0 rgba(0,0,0,0.28)",
              // Des balancements décalés : deux macarons côte à côte au même
              // rythme se lisent comme un seul bloc qui bouge.
              animationDuration: `${2.6 + (i % 4) * 0.4}s`,
            }}
          >
            <span className={cadre ? "text-xl leading-none" : "text-3xl leading-none"}>{m.emoji}</span>
            {m.texte !== "" && (
              <span className={`mt-0.5 font-black leading-tight ${cadre ? "text-[0.6rem]" : "text-sm"}`}>{m.texte}</span>
            )}
          </span>
        </span>
      ))}
    </div>
  );
}
