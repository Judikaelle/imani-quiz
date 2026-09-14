"use client";

import type { CleDeTemps } from "@/lib/duel/reveal-script";
import type { ReglageStickers, ReglageReveal, ReglageTemps } from "@/lib/reveal/reglage";
import { MOT_DU_STICKER, MOT_DU_TEMPS } from "@/lib/reveal/lexique";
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
/**
 * L'ordre des curseurs, et rien d'autre.
 *
 * Les noms et les phrases sont dans lib/reveal/lexique.ts : le même réglage
 * s'ouvre aussi en cliquant son bloc sur la scène, et il portait alors un
 * autre nom.
 */
const ORDINAIRE: (keyof ReglageTemps)[] = ["question", "revelation", "points"];
const CIRCONSTANCE: (keyof ReglageTemps)[] = ["frise", "courbe", "courbeDepassement", "dernierAppel"];
const STICKERS: (keyof ReglageStickers)[] = ["fenetreMs", "frappeDebutMs", "frappeFenetreMs"];
const PARI_PERDU: (keyof ReglageTemps["pariPerdu"])[] = ["miseDuHardi", "reponseDuHardi", "verdict", "lAutreJoueur", "points"];
const EXTREMES: (keyof ReglageTemps["extremes"])[] = ["premiereMise", "secondeMise", "reponses", "verdict", "points"];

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
        {ORDINAIRE.map((cle) => (
          <Curseur key={cle} libelle={MOT_DU_TEMPS[cle as CleDeTemps].nom} quoi={MOT_DU_TEMPS[cle as CleDeTemps].quoi} valeur={reglage.temps[cle] as number} onChange={(v) => poserTemps(cle, v)} onVise={onVise} cible={{ quoi: "temps", cle: cle as CleDeTemps }} employe={employes.has(cle)} vise={vise} />
        ))}
      </Groupe>

      <Groupe titre="Les temps de circonstance">
        {CIRCONSTANCE.map((cle) => (
          <Curseur key={cle} libelle={MOT_DU_TEMPS[cle as CleDeTemps].nom} quoi={MOT_DU_TEMPS[cle as CleDeTemps].quoi} valeur={reglage.temps[cle] as number} onChange={(v) => poserTemps(cle, v)} onVise={onVise} cible={{ quoi: "temps", cle: cle as CleDeTemps }} employe={employes.has(cle)} vise={vise} />
        ))}
      </Groupe>

      <Groupe titre="Les stickers et la frappe">
        {STICKERS.map((cle) => (
          <Curseur key={cle} libelle={MOT_DU_STICKER[cle].nom} quoi={MOT_DU_STICKER[cle].quoi} valeur={reglage.stickers[cle]} max={10_000} onChange={(v) => poserSticker(cle, v)} onVise={onVise} cible={{ quoi: "stickers", cle }} employe vise={vise} />
        ))}
      </Groupe>

      <Groupe titre="« Le pari perdu »">
        {PARI_PERDU.map((cle) => (
          <Curseur
            key={cle}
            libelle={MOT_DU_TEMPS[`pariPerdu.${cle}`].nom}
            quoi={MOT_DU_TEMPS[`pariPerdu.${cle}`].quoi}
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
        {EXTREMES.map((cle) => (
          <Curseur
            key={cle}
            libelle={MOT_DU_TEMPS[`extremes.${cle}`].nom}
            quoi={MOT_DU_TEMPS[`extremes.${cle}`].quoi}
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
