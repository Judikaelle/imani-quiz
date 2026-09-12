"use client";

/**
 * Les briques communes aux panneaux du Banc.
 *
 * Elles vivaient dans le panneau des temps, qui était alors le seul. Depuis
 * que l'apparence, les placements et les animations ont le leur, les recopier
 * aurait fait quatre titres de section légèrement différents — c'est ainsi
 * qu'un panneau finit par ne plus ressembler aux autres.
 */
export function Groupe({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[0.65rem] font-black uppercase tracking-[0.15em] text-muted-foreground">{titre}</h3>
      {children}
    </section>
  );
}

/**
 * Un curseur dont la valeur se voit directement sur la scène — une taille, un
 * décalage, une durée d'animation.
 *
 * Il ne désigne rien au survol, contrairement au curseur des temps : ce qu'il
 * change est sous les yeux, et un halo par-dessus masquerait justement le
 * changement qu'on cherche à juger.
 */
export function CurseurValeur({
  libelle,
  cle,
  quoi,
  valeur,
  onChange,
  min,
  max,
  pas,
  unite,
}: {
  libelle: string;
  /**
   * Ce qui distingue ce curseur de ses homonymes.
   *
   * « durée » apparaît neuf fois dans le panneau des animations, « décalage
   * horizontal » quatre fois dans celui des placements. Sans préfixe, neuf
   * `<label for>` pointent le même champ : cliquer le libellé de la neuvième
   * animation déplace le curseur de la première, et un lecteur d'écran
   * annonce neuf fois la même chose.
   */
  cle?: string;
  quoi?: string;
  valeur: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  pas: number;
  /** « × » affiche un multiplicateur à deux décimales ; tout le reste suit le nombre. */
  unite: string;
}) {
  const id = `v-${[cle, libelle].filter(Boolean).join("-").replace(/\s+/g, "-")}`;
  return (
    <div className="flex flex-col gap-0.5">
      <div className="grid grid-cols-[1fr_auto] items-baseline gap-2">
        <label className="text-xs font-bold" htmlFor={id}>
          {libelle}
        </label>
        <output className="font-mono text-[0.7rem]" style={{ color: "var(--candy-gold)" }}>
          {unite === "×" ? `×${valeur.toFixed(2)}` : `${valeur} ${unite}`}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={pas}
        value={valeur}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ accentColor: "var(--candy-gold)" }}
      />
      {quoi && <p className="text-[0.65rem] leading-snug text-muted-foreground">{quoi}</p>}
    </div>
  );
}

/**
 * Un champ de texte pour une valeur CSS libre — une couleur, une courbe.
 *
 * Libre à dessein : le banc doit pouvoir essayer ce qui n'existe pas encore
 * dans la palette ou dans les courbes déjà choisies, sans quoi il ne sert qu'à
 * choisir parmi ce qui est déjà décidé. Ce qui n'est pas utilisable se replie
 * sur le défaut à la fusion, plutôt que de peindre du vide.
 */
export function ChampCss({
  libelle,
  cle,
  quoi,
  valeur,
  onChange,
}: {
  libelle: string;
  /** Même rôle que sur le curseur : « courbe » ne désigne rien à lui seul, répété neuf fois. */
  cle?: string;
  quoi: string;
  valeur: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-black">{libelle}</span>
        <input
          type="text"
          value={valeur}
          onChange={(e) => onChange(e.target.value)}
          aria-label={cle ? `${libelle} — ${cle}` : libelle}
          className="w-40 rounded-lg border-2 border-border bg-card px-2 py-1 text-right font-mono text-[0.7rem]"
        />
      </span>
      <span className="text-[0.7rem] text-muted-foreground">{quoi}</span>
    </label>
  );
}
