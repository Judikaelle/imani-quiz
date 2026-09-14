"use client";

import type { CleDeTemps } from "@/lib/duel/reveal-script";
import type { ReglageStickers, ReglageReveal, ReglageTemps } from "@/lib/reveal/reglage";
import { marque, memeCible, type Vise } from "@/lib/reveal/vise";
import { Groupe } from "@/components/debug/banc/controles";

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
  ["dernierAppel", "« Dernière question ! »", "Un temps muet en tête, le temps que le sticker passe."],
];

const STICKERS: [keyof ReglageStickers, string, string][] = [
  ["fenetreMs", "un sticker à l'écran", "Combien de temps une annonce reste avant de se retirer."],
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
  onVise,
  cible,
  employe,
  vise,
  max = 9000,
}: {
  libelle: string;
  quoi?: string;
  valeur: number;
  onChange: (v: number) => void;
  onVise: (v: Vise) => void;
  /** Ce que ce curseur change, pour le désigner sur la scène. */
  cible: Vise;
  /** Le scénario affiché emploie-t-il ce temps ? Sinon, tourner le curseur ne montre rien. */
  employe: boolean;
  /** Ce qu'on survole ailleurs : si c'est ce curseur, il s'allume à son tour. */
  vise: Vise;
  max?: number;
}) {
  // Le survol POUR LA SOURIS, le focus POUR LA MANETTE : son navigateur donne
  // le focus sans jamais survoler quoi que ce soit, et l'outil serait muet
  // pour qui règle une manette en main.
  const designe = {
    onMouseEnter: () => onVise(cible),
    onMouseLeave: () => onVise(null),
    onFocus: () => onVise(cible),
    onBlur: () => onVise(null),
  };
  // L'identifiant vient de la CIBLE et non du libellé : trois groupes ont un
  // curseur « le décompte », et trois `id` identiques faisaient pointer les
  // trois étiquettes sur le même curseur — cliquer le libellé du pari perdu
  // donnait le focus à celui du déroulé ordinaire.
  const id = `t-${cible?.quoi ?? "x"}-${cible && "cle" in cible ? cible.cle : ""}`;
  return (
    // Éteint quand le scénario affiché n'emploie pas ce temps : le tourner ne
    // montrerait rien, et on chercherait la panne du mauvais côté. « Le pari
    // perdu » a son propre décompte ; celui du déroulé ordinaire ne le touche
    // pas.
    <div className={`flex flex-col gap-0.5 rounded-lg${employe ? "" : " opacity-40"}${marque(memeCible(vise, cible))}`} {...designe}>
      <div className="grid grid-cols-[1fr_auto] items-baseline gap-2">
        <label className="text-xs font-bold" htmlFor={id}>
          {libelle}
          {!employe && <span className="ml-1.5 font-normal text-muted-foreground">· hors de ce scénario</span>}
        </label>
        <output className="font-mono text-[0.7rem]" style={{ color: "var(--candy-gold)" }}>
          {valeur} ms
        </output>
      </div>
      <input
        id={id}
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

export function PanneauTemps({
  reglage,
  onChange,
  onVise,
  employes,
  vise,
}: {
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
  onVise: (v: Vise) => void;
  /** Les clés de temps que le scénario affiché emploie vraiment. */
  employes: ReadonlySet<string>;
  /** Ce qu'on survole, d'un côté comme de l'autre. */
  vise: Vise;
}) {
  const poserTemps = (cle: keyof ReglageTemps, v: number) =>
    onChange({ ...reglage, temps: { ...reglage.temps, [cle]: v } });
  const poserSticker = (cle: keyof ReglageStickers, v: number) =>
    onChange({ ...reglage, stickers: { ...reglage.stickers, [cle]: v } });

  return (
    <div className="flex flex-col gap-7">
      <Groupe titre="Le déroulé ordinaire">
        {ORDINAIRE.map(([cle, libelle, quoi]) => (
          <Curseur key={cle} libelle={libelle} quoi={quoi} valeur={reglage.temps[cle] as number} onChange={(v) => poserTemps(cle, v)} onVise={onVise} cible={{ quoi: "temps", cle: cle as CleDeTemps }} employe={employes.has(cle)} vise={vise} />
        ))}
      </Groupe>

      <Groupe titre="Les temps de circonstance">
        {CIRCONSTANCE.map(([cle, libelle, quoi]) => (
          <Curseur key={cle} libelle={libelle} quoi={quoi} valeur={reglage.temps[cle] as number} onChange={(v) => poserTemps(cle, v)} onVise={onVise} cible={{ quoi: "temps", cle: cle as CleDeTemps }} employe={employes.has(cle)} vise={vise} />
        ))}
      </Groupe>

      <Groupe titre="Les stickers et la frappe">
        {STICKERS.map(([cle, libelle, quoi]) => (
          <Curseur key={cle} libelle={libelle} quoi={quoi} valeur={reglage.stickers[cle]} max={10_000} onChange={(v) => poserSticker(cle, v)} onVise={onVise} cible={{ quoi: "stickers", cle }} employe vise={vise} />
        ))}
      </Groupe>

      <Groupe titre="« Le pari perdu »">
        {PARI_PERDU.map(([cle, libelle]) => (
          <Curseur
            key={cle}
            libelle={libelle}
            valeur={reglage.temps.pariPerdu[cle]}
            onChange={(v) => onChange({ ...reglage, temps: { ...reglage.temps, pariPerdu: { ...reglage.temps.pariPerdu, [cle]: v } } })}
            onVise={onVise}
            cible={{ quoi: "temps", cle: `pariPerdu.${cle}` }}
            employe={employes.has(`pariPerdu.${cle}`)}
            vise={vise}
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
            onVise={onVise}
            cible={{ quoi: "temps", cle: `extremes.${cle}` }}
            employe={employes.has(`extremes.${cle}`)}
            vise={vise}
          />
        ))}
      </Groupe>
    </div>
  );
}
