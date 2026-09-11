"use client";

import type { CleDeTemps } from "@/lib/duel/reveal-script";
import type { ReglageApparence, ReglageCartons, ReglageReveal, ReglageTemps } from "@/lib/reveal/reglage";
import { marque, memeCible, type Vise } from "@/lib/reveal/vise";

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

/**
 * Un curseur d'apparence — des pixels ou un multiplicateur, pas des
 * millisecondes.
 *
 * Il ne désigne rien sur la scène : sa valeur s'y voit directement, puisque
 * c'est la taille de ce qu'on regarde qui bouge. Un halo par-dessus
 * n'ajouterait rien et masquerait le changement qu'on cherche à juger.
 */
function CurseurTaille({
  libelle,
  quoi,
  valeur,
  onChange,
  min,
  max,
  pas,
  unite,
}: {
  libelle: string;
  quoi: string;
  valeur: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  pas: number;
  unite: string;
}) {
  const id = `a-${libelle.replace(/\s+/g, "-")}`;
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
      <input id={id} type="range" min={min} max={max} step={pas} value={valeur} onChange={(e) => onChange(Number(e.target.value))} style={{ accentColor: "var(--candy-gold)" }} />
      <p className="text-[0.65rem] leading-snug text-muted-foreground">{quoi}</p>
    </div>
  );
}

/**
 * Les réglages d'apparence qui se règlent au curseur.
 *
 * Déduit plutôt qu'énuméré : depuis que l'apparence porte aussi des couleurs,
 * une liste écrite à la main aurait laissé passer une teinte dans un curseur,
 * et le compilateur n'aurait rien eu à en dire.
 */
type CleTaille = { [K in keyof ReglageApparence]: ReglageApparence[K] extends number ? K : never }[keyof ReglageApparence];

const TAILLES: [CleTaille, string, string, number, number, number, string][] = [
  ["macaronPx", "taille d'un macaron", "Son diamètre. 96 px est la valeur d'origine.", 40, 180, 2, "px"],
  ["macaronTexte", "texte d'un macaron", "L'emoji et son mot, autour de leur taille d'origine.", 0.6, 2, 0.05, "×"],
  ["enonceTexte", "texte de l'énoncé", "La plus grosse chose à l'écran pendant la lecture.", 0.7, 2.2, 0.05, "×"],
  ["colonnesTexte", "texte des colonnes", "Les noms, les annonces et les réponses, des deux côtés.", 0.7, 1.8, 0.05, "×"],
  ["scoreTexte", "texte des scores", "Les deux nombres en tête de scène.", 0.7, 2, 0.05, "×"],
  ["blocRayon", "arrondi des blocs", "L'allure générale y tient beaucoup. 1.35 rem est l'origine.", 0, 3, 0.05, "rem"],
];

/** Les teintes, avec ce qu'elles peignent. */
const COULEURS: [Extract<keyof ReglageApparence, `couleur${string}`>, string, string][] = [
  ["couleurMien", "ta couleur", "Ta colonne, ton nom, ton score."],
  ["couleurSien", "celle de l'adversaire", "La colonne d'en face."],
  ["couleurJuste", "une bonne réponse", "Le verdict quand c'est juste."],
  ["couleurRate", "une réponse ratée", "Le verdict quand c'est manqué."],
];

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
  const poserCarton = (cle: keyof ReglageCartons, v: number) =>
    onChange({ ...reglage, cartons: { ...reglage.cartons, [cle]: v } });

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

      <Groupe titre="Les cartons et la frappe">
        {CARTONS.map(([cle, libelle, quoi]) => (
          <Curseur key={cle} libelle={libelle} quoi={quoi} valeur={reglage.cartons[cle]} max={10_000} onChange={(v) => poserCarton(cle, v)} onVise={onVise} cible={{ quoi: "carton", cle }} employe vise={vise} />
        ))}
      </Groupe>

      <Groupe titre="Les couleurs">
        {COULEURS.map(([cle, libelle, quoi]) => (
          <label key={cle} className="flex flex-col gap-1">
            <span className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-black">{libelle}</span>
              <input
                type="text"
                value={reglage.apparence[cle]}
                onChange={(e) => onChange({ ...reglage, apparence: { ...reglage.apparence, [cle]: e.target.value } })}
                aria-label={libelle}
                // Un champ libre et non un sélecteur de couleur : le banc doit
                // pouvoir essayer un jeton de la palette autant qu'une valeur
                // écrite à la main, et un sélecteur ne rend que du #rrggbb.
                className="w-40 rounded-lg border-2 border-border bg-card px-2 py-1 text-right font-mono text-[0.7rem]"
              />
            </span>
            <span className="text-[0.7rem] text-muted-foreground">{quoi}</span>
          </label>
        ))}
      </Groupe>

      <Groupe titre="Les tailles">
        {TAILLES.map(([cle, libelle, quoi, min, max, pas, unite]) => (
          <CurseurTaille
            key={cle}
            libelle={libelle}
            quoi={quoi}
            valeur={reglage.apparence[cle]}
            min={min}
            max={max}
            pas={pas}
            unite={unite}
            onChange={(v) => onChange({ ...reglage, apparence: { ...reglage.apparence, [cle]: v } })}
          />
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
