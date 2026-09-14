"use client";

import type { CleDeTemps } from "@/lib/duel/reveal-script";
import { REGLAGE_DEFAUT, type ReglageStickers, type ReglageReveal, type ReglageTemps } from "@/lib/reveal/reglage";
import { BORNES_DU_STICKER, BORNES_DU_TEMPS, MOT_DU_STICKER, MOT_DU_TEMPS } from "@/lib/reveal/lexique";
import type { Vise } from "@/lib/reveal/vise";
import { CurseurValeur, Groupe } from "@/components/debug/banc/controles";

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
          <CurseurValeur
            key={cle}
            libelle={MOT_DU_TEMPS[cle as CleDeTemps].nom}
            quoi={MOT_DU_TEMPS[cle as CleDeTemps].quoi}
            cle="temps"
            valeur={reglage.temps[cle] as number}
            defaut={REGLAGE_DEFAUT.temps[cle] as number}
            {...BORNES_DU_TEMPS}
            onChange={(v) => poserTemps(cle, v)}
            onVise={onVise}
            cible={{ quoi: "temps", cle: cle as CleDeTemps }}
            employe={employes.has(cle)}
            vise={vise}
          />
        ))}
      </Groupe>

      <Groupe titre="Les temps de circonstance">
        {CIRCONSTANCE.map((cle) => (
          <CurseurValeur
            key={cle}
            libelle={MOT_DU_TEMPS[cle as CleDeTemps].nom}
            quoi={MOT_DU_TEMPS[cle as CleDeTemps].quoi}
            cle="temps"
            valeur={reglage.temps[cle] as number}
            defaut={REGLAGE_DEFAUT.temps[cle] as number}
            {...BORNES_DU_TEMPS}
            onChange={(v) => poserTemps(cle, v)}
            onVise={onVise}
            cible={{ quoi: "temps", cle: cle as CleDeTemps }}
            employe={employes.has(cle)}
            vise={vise}
          />
        ))}
      </Groupe>

      <Groupe titre="Les stickers et la frappe">
        {STICKERS.map((cle) => (
          <CurseurValeur
            key={cle}
            libelle={MOT_DU_STICKER[cle].nom}
            quoi={MOT_DU_STICKER[cle].quoi}
            cle="sticker"
            valeur={reglage.stickers[cle]}
            defaut={REGLAGE_DEFAUT.stickers[cle]}
            {...BORNES_DU_STICKER}
            onChange={(v) => poserSticker(cle, v)}
            onVise={onVise}
            cible={{ quoi: "stickers", cle }}
            vise={vise}
          />
        ))}
      </Groupe>

      <Groupe titre="« Le pari perdu »">
        {PARI_PERDU.map((cle) => (
          <CurseurValeur
            key={cle}
            libelle={MOT_DU_TEMPS[`pariPerdu.${cle}`].nom}
            quoi={MOT_DU_TEMPS[`pariPerdu.${cle}`].quoi}
            cle="pari-perdu"
            valeur={reglage.temps.pariPerdu[cle]}
            defaut={REGLAGE_DEFAUT.temps.pariPerdu[cle]}
            {...BORNES_DU_TEMPS}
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
          <CurseurValeur
            key={cle}
            libelle={MOT_DU_TEMPS[`extremes.${cle}`].nom}
            quoi={MOT_DU_TEMPS[`extremes.${cle}`].quoi}
            cle="extremes"
            valeur={reglage.temps.extremes[cle]}
            defaut={REGLAGE_DEFAUT.temps.extremes[cle]}
            {...BORNES_DU_TEMPS}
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
