"use client";

import type { CleDeTemps } from "@/lib/duel/reveal-script";
import { REGLAGE_DEFAUT, type ReglageReveal, type ReglageTemps } from "@/lib/reveal/reglage";
import { BORNES_DU_TEMPS, MOT_DU_TEMPS } from "@/lib/reveal/lexique";
import type { DesignateurDeVise, Vise } from "@/lib/reveal/vise";
import { CurseurValeur, Groupe } from "@/components/debug/banc/controles";

/**
 * Les durées, une par curseur.
 *
 * Rangées dans l'ordre où un récit les emploie — l'énoncé, les annonces, les
 * réponses, le verdict, le décompte — puis les temps de circonstance. On règle
 * en descendant.
 *
 * Il y en avait dix-sept : sept partagés et dix appartenant en propre aux deux
 * seuls scénarios qui déroulaient les joueurs séparément. Ils le font tous
 * depuis qu'un scénario déclare son ordre de dévoilement, et les temps nomment
 * donc ce qu'ils posent plutôt que le récit qui les emploie.
 */
/**
 * Les temps DU SCÉNARIO, et eux seuls.
 *
 * La fenêtre d'un sticker et la frappe de l'énoncé vivaient ici aussi. Ce sont
 * des rythmes internes, pas des temps du déroulé, et ils ont leur onglet
 * depuis qu'on peut ouvrir les stickers sans en attraper un au vol. Les
 * laisser aux deux endroits donnait les mêmes trois curseurs par deux chemins.
 *
 * L'ordre des curseurs, et rien d'autre.
 *
 * Les noms et les phrases sont dans lib/reveal/lexique.ts : le même réglage
 * s'ouvre aussi en cliquant son bloc sur la scène, et il portait alors un
 * autre nom.
 */
const RECIT: (keyof ReglageTemps)[] = [
  "question",
  "mise",
  "misesEnsemble",
  "reponse",
  "reponsesEnsemble",
  "verdict",
  "points",
];
const CIRCONSTANCE: (keyof ReglageTemps)[] = ["frise", "courbe", "courbeDepassement", "dernierAppel"];

export function PanneauTemps({
  reglage,
  onChange,
  onVise,
  employes,
  vise,
}: {
  reglage: ReglageReveal;
  onChange: (suite: ReglageReveal) => void;
  onVise: DesignateurDeVise;
  /** Les clés de temps que le scénario affiché emploie vraiment. */
  employes: ReadonlySet<string>;
  /** Ce qu'on survole, d'un côté comme de l'autre. */
  vise: Vise;
}) {
  const poserTemps = (cle: keyof ReglageTemps, v: number) =>
    onChange({ ...reglage, temps: { ...reglage.temps, [cle]: v } });

  return (
    <div className="flex flex-col gap-7">
      <Groupe titre="Les temps du récit">
        {RECIT.map((cle) => (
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

    </div>
  );
}
