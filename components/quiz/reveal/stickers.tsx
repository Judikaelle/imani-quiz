"use client";

/**
 * Les macarons, dans les marges du projecteur.
 *
 * Un autocollant se colle et reste collé : celui de la série ne paraissait
 * qu'à l'instant où elle rapportait des points, c'est-à-dire une seconde par
 * question — de quoi le manquer, et surtout de quoi ne pas suivre ce qui se
 * suit justement d'une carte à l'autre. Il vit maintenant en permanence, tant
 * que la série tient.
 *
 * Dans les marges parce que la scène est déjà pleine et que la place y est
 * perdue : la colonne de contenu est centrée, et sur un écran large il reste
 * une bande de chaque côté. La pile est prévue pour plusieurs — d'autres
 * macarons viendront s'y empiler.
 *
 * Masqués en dessous de 1280 px : sous cette largeur les bandes n'existent
 * plus, et un macaron par-dessus la scène volerait la place de ce qu'il
 * commente.
 */
export interface Sticker {
  /** Identité stable : elle sert de clé, et son changement rejoue l'arrivée. */
  id: string;
  emoji: string;
  texte: string;
  tone: string;
}

export function PileDeStickers({ stickers, cote }: { stickers: Sticker[]; cote: "left" | "right" }) {
  if (stickers.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed top-1/4 z-20 hidden w-28 flex-col items-center gap-4 xl:flex ${
        cote === "left" ? "left-3" : "right-3"
      }`}
    >
      {stickers.map((s, i) => (
        // Deux enveloppes : l'inclinaison sur l'une, le balancement sur
        // l'autre. Une animation écrase la transformation de l'élément
        // qu'elle anime, et le macaron se serait redressé en se balançant.
        <span
          key={s.id}
          className="duel-pop block"
          style={{ transform: `rotate(${i % 2 ? 5 : -6}deg)`, animationDelay: `${i * 120}ms` }}
        >
          <span
            className="duel-wobble flex size-24 flex-col items-center justify-center rounded-full border-[5px] text-center"
            style={{
              background: s.tone,
              borderColor: "rgba(255,255,255,0.9)",
              color: "var(--candy-ink)",
              boxShadow: "0 6px 0 rgba(0,0,0,0.28)",
              animationDuration: `${2.6 + i * 0.4}s`,
            }}
          >
            <span className="text-3xl leading-none">{s.emoji}</span>
            <span className="mt-0.5 text-lg font-black leading-none">{s.texte}</span>
          </span>
        </span>
      ))}
    </div>
  );
}
