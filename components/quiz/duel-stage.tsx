/**
 * Le décor du duel : formes gonflées, friandises et jouets en fond, le joker
 * emblème de la maison. Tout est fixe, derrière, et sans prise au clic —
 * rien ici ne doit décaler la mise en page ni intercepter un geste. Sous
 * prefers-reduced-motion, les animations s'arrêtent (feuille de style) et
 * les formes restent — c'est le mouvement qui gêne, pas la couleur.
 *
 * Contrairement à Hyphe (dont ce composant est extrait), Tricky Quiz n'a
 * qu'un seul thème visuel — "bonbon" est posé en dur dans globals.css, il
 * n'y a donc pas de sélecteur de thème à surveiller ni de thème à restaurer
 * en sortie.
 */
const BLOBS = [
  { size: "34rem", color: "var(--candy-p2)", top: "-12rem", right: "-10rem", delay: "0s" },
  { size: "22rem", color: "var(--candy-p1)", bottom: "-8rem", left: "-7rem", delay: "-7s" },
  { size: "14rem", color: "var(--candy-gold)", top: "38%", left: "46%", delay: "-13s" },
  { size: "18rem", color: "var(--candy-magic)", bottom: "22%", right: "12%", delay: "-4s" },
];

/** Friandises et jouets, en fond très léger — le vocabulaire de l'univers, pas un décor de fête foraine. */
const SPRINKLES = [
  { emoji: "🍬", left: "8%", size: "2.4rem", delay: "0s", duration: "31s" },
  { emoji: "🎲", left: "24%", size: "2rem", delay: "-9s", duration: "26s" },
  { emoji: "🍭", left: "41%", size: "2.6rem", delay: "-17s", duration: "34s" },
  { emoji: "🎈", left: "58%", size: "2.2rem", delay: "-5s", duration: "29s" },
  { emoji: "🧁", left: "74%", size: "2rem", delay: "-21s", duration: "37s" },
  { emoji: "⭐", left: "89%", size: "1.8rem", delay: "-13s", duration: "24s" },
  { emoji: "🍌", left: "16%", size: "2.2rem", delay: "-12s", duration: "33s" },
  { emoji: "🍌", left: "82%", size: "1.9rem", delay: "-3s", duration: "28s" },
];

export function DuelStage() {
  return (
    <div className="candy-stage" aria-hidden="true">
      {BLOBS.map((b) => (
        <span
          key={`${b.top ?? b.bottom}-${b.left ?? b.right}`}
          className="candy-blob"
          style={{
            width: b.size,
            height: b.size,
            background: b.color,
            top: b.top,
            bottom: b.bottom,
            left: b.left,
            right: b.right,
            animationDelay: b.delay,
          }}
        />
      ))}

      {SPRINKLES.map((s) => (
        <span
          key={`${s.emoji}-${s.left}`}
          className="candy-sprinkle"
          style={{ left: s.left, bottom: "-8rem", fontSize: s.size, animationDelay: s.delay, animationDuration: s.duration }}
        >
          {s.emoji}
        </span>
      ))}

      {/* Le joker, emblème de la maison, posé en grand sur le flanc gauche. */}
      <span className="candy-mark" style={{ left: "-4rem", top: "22%", fontSize: "20rem" }}>
        🃏
      </span>
    </div>
  );
}
