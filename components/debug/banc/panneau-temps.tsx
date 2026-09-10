"use client";

import type { ReglageCartons, ReglageReveal, ReglageTemps } from "@/lib/reveal/reglage";

/**
 * Les durées, une par curseur.
 *
 * Rangées comme le scénario les emploie et non par ordre alphabétique : le
 * déroulé ordinaire d'abord, puisqu'il sert à neuf scénarios sur onze, puis
 * les temps circonstanciels, puis les deux scénarios qui déroulent les joueurs
 * séparément. On règle en descendant.
 */
const ORDINAIRE: [keyof ReglageTemps, string, string][] = [
  ["question", "l'énoncé", "Il s'écrit pendant ce temps. Partagé par tous les scénarios."],
  ["revelation", "la révélation", "Annonces, réponses et verdict d'un bloc — le déroulé ordinaire."],
  ["points", "le décompte", "L'addition terme à terme, et le tableau qui bouge."],
];

const CIRCONSTANCE: [keyof ReglageTemps, string, string][] = [
  ["frise", "la course des temps", "Glissée avant le décompte quand les deux ont juste."],
  ["courbe", "la courbe", "Ferme la dernière question du duel."],
  ["courbeDepassement", "la courbe d'un dépassement", "Plus brève : elle surgit en cours de duel, puis se replie."],
  ["dernierAppel", "« Dernière question ! »", "Un temps muet en tête, le temps que le carton passe."],
];

const CARTONS: [keyof ReglageCartons, string, string][] = [
  ["fenetreMs", "un carton à l'écran", "Combien de temps une annonce reste avant de se retirer."],
  ["frappeDebutMs", "avant la frappe", "Le silence avant que l'énoncé ne commence à s'écrire."],
  ["frappeFenetreMs", "durée de la frappe", "Sur combien de temps l'énoncé s'écrit en entier."],
];

const PARI_PERDU: [keyof ReglageTemps["pariPerdu"], string][] = [
  ["miseDuHardi", "la mise du hardi"],
  ["reponseDuHardi", "sa réponse"],
  ["verdict", "le verdict"],
  ["lAutreJoueur", "l'autre joueur"],
  ["points", "le décompte"],
];

const EXTREMES: [keyof ReglageTemps["extremes"], string][] = [
  ["premiereMise", "la première mise"],
  ["secondeMise", "la seconde"],
  ["reponses", "les réponses"],
  ["verdict", "le verdict"],
  ["points", "le décompte"],
];

function Curseur({
  libelle,
  quoi,
  valeur,
  onChange,
  max = 9000,
}: {
  libelle: string;
  quoi?: string;
  valeur: number;
  onChange: (v: number) => void;
  max?: number;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <div className="grid grid-cols-[1fr_auto] items-baseline gap-2">
        <label className="text-xs font-bold" htmlFor={`t-${libelle}`}>
          {libelle}
        </label>
        <output className="font-mono text-[0.7rem]" style={{ color: "var(--candy-gold)" }}>
          {valeur} ms
        </output>
      </div>
      <input
        id={`t-${libelle}`}
        type="range"
        min={0}
        max={max}
        step={100}
        value={valeur}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ accentColor: "var(--candy-gold)" }}
      />
      {quoi && <p className="text-[0.65rem] leading-snug text-muted-foreground">{quoi}</p>}
    </div>
  );
}

function Groupe({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[0.65rem] font-black uppercase tracking-[0.15em] text-muted-foreground">{titre}</h3>
      {children}
    </section>
  );
}

export function PanneauTemps({
  reglage,
  onChange,
}: {
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
}) {
  const poserTemps = (cle: keyof ReglageTemps, v: number) =>
    onChange({ ...reglage, temps: { ...reglage.temps, [cle]: v } });
  const poserCarton = (cle: keyof ReglageCartons, v: number) =>
    onChange({ ...reglage, cartons: { ...reglage.cartons, [cle]: v } });

  return (
    <div className="flex flex-col gap-7">
      <Groupe titre="Le déroulé ordinaire">
        {ORDINAIRE.map(([cle, libelle, quoi]) => (
          <Curseur key={cle} libelle={libelle} quoi={quoi} valeur={reglage.temps[cle] as number} onChange={(v) => poserTemps(cle, v)} />
        ))}
      </Groupe>

      <Groupe titre="Les temps de circonstance">
        {CIRCONSTANCE.map(([cle, libelle, quoi]) => (
          <Curseur key={cle} libelle={libelle} quoi={quoi} valeur={reglage.temps[cle] as number} onChange={(v) => poserTemps(cle, v)} />
        ))}
      </Groupe>

      <Groupe titre="Les cartons et la frappe">
        {CARTONS.map(([cle, libelle, quoi]) => (
          <Curseur key={cle} libelle={libelle} quoi={quoi} valeur={reglage.cartons[cle]} max={10_000} onChange={(v) => poserCarton(cle, v)} />
        ))}
      </Groupe>

      <Groupe titre="« Le pari perdu »">
        {PARI_PERDU.map(([cle, libelle]) => (
          <Curseur
            key={cle}
            libelle={libelle}
            valeur={reglage.temps.pariPerdu[cle]}
            onChange={(v) => onChange({ ...reglage, temps: { ...reglage.temps, pariPerdu: { ...reglage.temps.pariPerdu, [cle]: v } } })}
          />
        ))}
      </Groupe>

      <Groupe titre="« Tout les oppose »">
        {EXTREMES.map(([cle, libelle]) => (
          <Curseur
            key={cle}
            libelle={libelle}
            valeur={reglage.temps.extremes[cle]}
            onChange={(v) => onChange({ ...reglage, temps: { ...reglage.temps, extremes: { ...reglage.temps.extremes, [cle]: v } } })}
          />
        ))}
      </Groupe>
    </div>
  );
}
