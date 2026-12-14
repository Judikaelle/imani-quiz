"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RevealMulti } from "@/components/multi/reveal-multi";
import { useDuelSounds } from "@/components/quiz/duel-sounds";
import {
  partieFabriquee,
  REGLAGES_PAR_DEFAUT,
  type ReglagesDeLaPartie,
  SITUATIONS_FABRIQUEES,
  type SituationFabriquee,
  TABLES_DE_CONFIANCE,
} from "@/lib/debug/partie-fabriquee";
import type { MomentDeLaConfiance } from "@/lib/multi/arene";
import { CONFIDENCE_OPTIONS, type Confidence } from "@/lib/quiz/confidence";

/**
 * LE REVEAL DE L'ARÈNE, À L'ÉPREUVE (Debug › Éprouver ; Tony, 2 décembre
 * 2026 : « montre-moi le reveal multijoueur, et que je puisse cocher des
 * réglages pour vérifier que les choses vont bien »).
 *
 * Il monte le VRAI projecteur (`RevealMulti`) sur une partie fabriquée
 * (lib/debug/partie-fabriquee.ts, scorée par le vrai barème), avec une horloge
 * qu'on pilote : lire, arrêter, rembobiner, ralentir. Rien n'est recopié : ce
 * qu'on voit ici est ce que la table voit en partie.
 *
 * Deux aides à la vérification : la liste de ce qui a changé, à cocher à mesure
 * qu'on l'a vu (gardée dans ce navigateur), et les chevauchements, mesurés à
 * chaque instant et cerclés de rouge — à l'œil, on en rate.
 */

/** Ce qu'apportent la 0.91.3 et la 0.91.4, à cocher une fois vu. */
const A_VERIFIER = [
  "Le reveal va moins vite (tempo 1,4), du vol des figures au classement",
  "La question paraît simplement, en fondu",
  "Les situations de confiance (« Situation de confiance ») : chacune révèle les confiances à son moment — avant la question, juste avant le verdict, en chute, ou au sort de chacun",
  "Aucune confiance ne se voit sur les plaques avant son moment",
  "À son sort, chaque bulle revient — sans points dedans",
  "Les étiquettes « Si c’est ça… » sont à la même distance de leur tuile, dessus comme dessous",
  "La vedette : bulle dorée, plus grosse, sous le projecteur, et l’accroche en deux temps (« Léa ne doute pas. » … « Les autres, si. »)",
  "Les tuiles paraissent et montent doucement à leur place — ni chute, ni écrasement, ni poussière",
  "Plus de « Clac ! » quand une trappe s'ouvre, et la jointure des battants est à peine visible",
  "Plus de noir : voile violet léger, tuiles tombées pâles, salle claire",
  "Aucun autocollant, aucune affiche, plus de « table coupée en deux »",
  "« Si c'est ça… » au-dessus de la rangée du haut ou sous celle du bas, jamais cachée",
  "L’aura dorée : seule bonne réponse, dès le verdict ; plusieurs, seulement sur la plus rapide quand elle passe sa ligne",
  "Classement épuré, et tout arrondi : barres et points qui arrivent suivent la forme des lignes",
  "Pendant le calcul des points, le classement ne bouge pas ; à la fin, le grand reclassement : lignes soulevées, traînée verte qui monte, rouge qui descend, rangs qui basculent, couronne qui tombe",
  "Les médailles, petites, pendent à la hanche et ne cachent pas la figure",
  "« Bonne réponse » et le drapeau du temps ne se posent sur aucune tête",
  "Au verdict : une onde dorée, puis des confettis qui retombent",
  "Aucun chevauchement relevé pendant toute la question",
];
const CLE_DES_VERIFS = "debug-arene-verifs-3";

/** Les paires d'éléments qui ne doivent pas se recouvrir — les mêmes que la sonde du 1er décembre. */
const GROUPES: Record<string, string> = {
  plaque: "[data-arene] [data-siege]",
  medaille: "[data-arene-medaille]",
  drapeau: "[data-arene-drapeau]",
  etiquette: "[data-arene-etiquette]",
  tete: "[data-arene-figure]",
  horloge: "[data-arene-horloge]",
  si: ".arene-si .multi-si",
  tuile: "[data-arene-tuile]",
};
const INTERDITS = new Set([
  "plaque/plaque", "medaille/tete", "medaille/plaque", "medaille/medaille", "drapeau/drapeau", "drapeau/plaque",
  "etiquette/plaque", "etiquette/tete", "horloge/tete", "si/tete", "si/tuile", "si/plaque", "plaque/tuile",
]);

const FIN_DU_CURSEUR_MS = 70_000;

export function BancDeLArene({ moi }: { moi: string }) {
  const [reglages, setReglages] = useState<ReglagesDeLaPartie>(REGLAGES_PAR_DEFAUT);
  const [t, setT] = useState(0);
  const [enLecture, setEnLecture] = useState(true);
  const [vitesse, setVitesse] = useState(1);
  const [avecSon, setAvecSon] = useState(false);
  // Dans la page d'abord : ouvert en plein écran, le banc recouvrait les autres
  // Outils et la barre des onglets du debug, et prenait leurs clics (trois
  // parcours refusés à la poussée du 9 décembre 2026). Le plein écran se coche.
  const [pleinEcran, setPleinEcran] = useState(false);
  const [moment, setMoment] = useState<MomentDeLaConfiance | null>(null);
  const [panneau, setPanneau] = useState(true);
  const [voirChevauchements, setVoirChevauchements] = useState(true);
  const [chevauchements, setChevauchements] = useState<string[]>([]);
  const [verifs, setVerifs] = useState<boolean[]>(() => A_VERIFIER.map(() => false));
  // Lues après le montage : au rendu du serveur, il n'y a pas de stockage, et le premier rendu doit être le même.
  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const lu = JSON.parse(localStorage.getItem(CLE_DES_VERIFS) ?? "[]");
        setVerifs(A_VERIFIER.map((_, k) => !!lu[k]));
      } catch {}
    }, 0);
    return () => clearTimeout(id);
  }, []);
  const playFx = useDuelSounds(avecSon, 0.6);
  const scene = useRef<HTMLDivElement>(null);
  const partie = useMemo(() => partieFabriquee(reglages, moi), [reglages, moi]);
  // Changer un réglage, c'est rejouer : nouvelle clé, horloge à zéro.
  const [prise, setPrise] = useState(0);
  const regler = (r: Partial<ReglagesDeLaPartie>) => {
    setReglages((x) => ({ ...x, ...r }));
    setT(0);
    setEnLecture(true);
    setPrise((n) => n + 1);
  };

  // L'horloge : elle avance d'elle-même à la vitesse choisie, tant qu'on lit.
  useEffect(() => {
    if (!enLecture) return;
    let avant = performance.now();
    let image = 0;
    const tic = (maintenant: number) => {
      // Calé sur l'heure réelle, et non sur le nombre d'images : une page lente (le mode
      // développement, un panneau en arrière-plan) garde l'heure juste. Plafonné à deux
      // secondes, pour qu'un onglet en veille ne fasse pas filer la scène.
      const dt = Math.min(2_000, maintenant - avant) * vitesse;
      avant = maintenant;
      setT((x) => Math.min(FIN_DU_CURSEUR_MS, x + dt));
      image = requestAnimationFrame(tic);
    };
    image = requestAnimationFrame(tic);
    return () => cancelAnimationFrame(image);
  }, [enLecture, vitesse]);

  // Les chevauchements : mesurés toutes les 150 ms, cerclés de rouge, et listés.
  useEffect(() => {
    const racine = scene.current;
    if (!racine) return;
    const cercles = new Set<HTMLElement>();
    const effacer = () => {
      for (const el of cercles) el.style.outline = "";
      cercles.clear();
    };
    // Coupé : rien ne se mesure, et la liste ne s'affiche plus.
    if (!voirChevauchements) return;
    const id = window.setInterval(() => {
      effacer();
      const vus: { g: string; nom: string; e: HTMLElement; r: DOMRect }[] = [];
      for (const [g, sel] of Object.entries(GROUPES))
        for (const el of racine.querySelectorAll<HTMLElement>(sel)) {
          const st = getComputedStyle(el);
          if (Number(st.opacity) < 0.15 || st.display === "none") continue;
          let r = el.getBoundingClientRect();
          if (g === "tete") r = new DOMRect(r.x + r.width * 0.2, r.y + r.height * 0.05, r.width * 0.6, r.height * 0.5);
          const d = el.dataset;
          vus.push({ g, nom: d.siege ?? d.areneMedaille ?? d.areneDrapeau ?? d.areneFigure ?? d.areneTuile ?? "", e: el, r });
        }
      const trouves: string[] = [];
      for (let i = 0; i < vus.length; i++)
        for (let j = i + 1; j < vus.length; j++) {
          const [a, b] = [vus[i], vus[j]];
          const cle = INTERDITS.has(`${a.g}/${b.g}`) ? `${a.g}/${b.g}` : INTERDITS.has(`${b.g}/${a.g}`) ? `${b.g}/${a.g}` : null;
          if (!cle || (cle === "medaille/tete" && a.nom === b.nom)) continue;
          const l = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) - 2;
          const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) - 2;
          if (l <= 0 || h <= 0 || l * h < 30) continue;
          for (const x of [a, b]) {
            x.e.style.outline = "3px solid #ff3b5c";
            cercles.add(x.e);
          }
          trouves.push(`${cle} : ${a.nom || "—"} / ${b.nom || "—"}`);
        }
      setChevauchements((avant) => (avant.join() === trouves.join() ? avant : trouves));
    }, 150);
    return () => {
      clearInterval(id);
      effacer();
    };
  }, [voirChevauchements, prise]);

  const cocher = (k: number) =>
    setVerifs((v) => {
      const n = v.map((x, i) => (i === k ? !x : x));
      try {
        localStorage.setItem(CLE_DES_VERIFS, JSON.stringify(n));
      } catch {}
      return n;
    });

  const bouton = "rounded-lg border-2 px-2.5 py-1 text-xs font-black";
  const choisi = (oui: boolean) =>
    oui
      ? { background: "var(--candy-gold)", borderColor: "var(--candy-gold)", color: "var(--candy-ink)" }
      : { background: "var(--card)", borderColor: "var(--border)" };

  return (
    <div className="flex flex-col gap-4" data-banc-arene="">
      <p className="text-xs text-muted-foreground">
        Le vrai projecteur, sur une partie fabriquée et scorée par le vrai barème. Changer un réglage rejoue la question.
      </p>

      {/* La scène et, À CÔTÉ d'elle, la colonne des réglages : par-dessus, elle cachait le
          classement (Tony, 2 décembre 2026). La scène se resserre quand la colonne est ouverte. */}
      <div
        className={pleinEcran ? "fixed inset-0 z-40 flex bg-background" : "relative flex overflow-hidden rounded-2xl border-[3px] border-border"}
        style={pleinEcran ? undefined : { height: "100dvh" }}
      >
      <div ref={scene} className="relative min-w-0 flex-1 overflow-hidden" style={{ transform: "translate(0)" }}>
        <RevealMulti
          key={prise}
          // Le tirage change aussi la partie : la formule de l'accroche en dépend (`tourDeLAccroche`).
          partieId={`debug-arene-${reglages.graine}`}
          etat={partie.etat}
          recap={partie.recap}
          classement={partie.classement}
          username={moi}
          playFx={playFx}
          horlogeImposee={t}
          momentImpose={moment}
          // À la fin de la question, le projecteur demande la suite : ici, on s'arrête.
          onAvancer={() => setEnLecture(false)}
          onVoirClassement={() => {}}
        />
        {!panneau && (
          <button type="button" onClick={() => setPanneau(true)} className={`${bouton} absolute bottom-3 right-3 z-50`} style={choisi(true)}>
            ◂ Réglages
          </button>
        )}
      </div>

        {panneau && (
        <aside className="w-[22rem] shrink-0 overflow-y-auto border-l-[3px] border-border bg-card p-3 text-sm" data-banc-reglages="">
            <div className="flex flex-col gap-3">
              <button type="button" onClick={() => setPanneau(false)} className={`${bouton} self-end`} style={choisi(false)}>
                Replier ▸
              </button>
              {/* L'horloge */}
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className={bouton} style={choisi(true)} onClick={() => setEnLecture((x) => !x)}>
                  {enLecture ? "⏸ Pause" : "▶ Lire"}
                </button>
                <button type="button" className={bouton} style={choisi(false)} onClick={() => regler({})}>
                  ⟲ Rejouer
                </button>
                {[0.25, 0.5, 1, 2].map((v) => (
                  <button key={v} type="button" className={bouton} style={choisi(vitesse === v)} onClick={() => setVitesse(v)}>
                    ×{v}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs">
                <span className="w-14 tabular-nums">{(t / 1000).toFixed(1)} s</span>
                <input
                  type="range"
                  min={0}
                  max={FIN_DU_CURSEUR_MS}
                  step={50}
                  value={t}
                  onChange={(e) => {
                    setEnLecture(false);
                    setT(Number(e.target.value));
                  }}
                  className="flex-1"
                  aria-label="Instant du projecteur"
                />
              </label>

              {/* La table */}
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-1 text-xs font-black uppercase tracking-wider text-muted-foreground">La table</legend>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="w-20 text-xs">À table</span>
                  {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <button key={n} type="button" className={bouton} style={choisi(reglages.joueurs === n)} onClick={() => regler({ joueurs: n })}>
                      {n}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="w-20 text-xs">Situation</span>
                  {SITUATIONS_FABRIQUEES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={bouton}
                      style={choisi(reglages.situation === s.id)}
                      onClick={() => regler({ situation: s.id as SituationFabriquee })}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="w-20 text-xs">Moi</span>
                  {(["juste", "faux", "silence"] as const).map((m) => (
                    <button key={m} type="button" className={bouton} style={choisi(reglages.moi === m)} onClick={() => regler({ moi: m })}>
                      {m}
                    </button>
                  ))}
                  <select
                    value={reglages.maMise}
                    onChange={(e) => regler({ maMise: e.target.value as Confidence })}
                    className="rounded-lg border-2 border-border bg-card px-1.5 py-1 text-xs"
                    aria-label="Ma mise"
                  >
                    {CONFIDENCE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.emoji} {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="w-20 text-xs">Question</span>
                  {[0, 1, 2, 3].map((k) => (
                    <button key={k} type="button" className={bouton} style={choisi(reglages.index === k)} onClick={() => regler({ index: k })}>
                      {k + 1}
                    </button>
                  ))}
                  <span className="text-[calc(0.65rem*var(--echelle-texte,1))] text-muted-foreground">course : au cou, puis au podium</span>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="w-20 text-xs">Les autres</span>
                  {(
                    [
                      ["hasard", "mises au hasard"],
                      ["basses", "🎲😕 seulement"],
                    ] as const
                  ).map(([id, label]) => (
                    <button key={id} type="button" className={bouton} style={choisi(reglages.misesDesAutres === id)} onClick={() => regler({ misesDesAutres: id })}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-1" data-banc-tables-de-confiance="">
                  <span className="text-xs">Situation de confiance (la table entière, écrite d’avance)</span>
                  <div className="flex flex-wrap gap-1">
                    <button type="button" className={bouton} style={choisi(reglages.tableDeConfiance === null)} onClick={() => regler({ tableDeConfiance: null })}>
                      aucune
                    </button>
                    {TABLES_DE_CONFIANCE.map((x) => (
                      <button
                        key={x.id}
                        type="button"
                        className={bouton}
                        style={choisi(reglages.tableDeConfiance === x.id)}
                        title={`La confiance se révèle ${x.moment}`}
                        onClick={() => regler({ tableDeConfiance: x.id, joueurs: x.places.length })}
                      >
                        {x.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <span className="w-20 text-xs">Moment</span>
                  {(
                    [
                      [null, "selon la table"],
                      ["avant", "avant"],
                      ["avant-le-verdict", "juste avant le verdict"],
                      ["chute", "en chute"],
                      ["au-sort", "au sort"],
                    ] as const
                  ).map(([v, label]) => (
                    <button
                      key={label}
                      type="button"
                      className={bouton}
                      style={choisi(moment === v)}
                      onClick={() => {
                        setMoment(v);
                        regler({});
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={reglages.finale} onChange={(e) => regler({ finale: e.target.checked })} />
                  Dernière question (annonce + récap de fin)
                </label>
                <button type="button" className={`${bouton} self-start`} style={choisi(false)} onClick={() => regler({ graine: reglages.graine + 1 })}>
                  🎲 Autre tirage (et autre accroche)
                </button>
              </fieldset>

              {/* L'affichage */}
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1 text-xs font-black uppercase tracking-wider text-muted-foreground">Affichage</legend>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={pleinEcran} onChange={(e) => setPleinEcran(e.target.checked)} />
                  Plein écran, comme en partie
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={voirChevauchements} onChange={(e) => setVoirChevauchements(e.target.checked)} />
                  Cercler les chevauchements en rouge
                </label>
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={avecSon} onChange={(e) => setAvecSon(e.target.checked)} />
                  Avec le son
                </label>
                {voirChevauchements && (
                  <p className="text-xs" data-banc-chevauchements={chevauchements.length}>
                    {chevauchements.length === 0 ? "✓ Aucun chevauchement en ce moment" : `⚠ ${chevauchements.join(" · ")}`}
                  </p>
                )}
              </fieldset>

              {/* Ce qu'on vérifie */}
              <fieldset className="flex flex-col gap-1.5">
                <legend className="mb-1 text-xs font-black uppercase tracking-wider text-muted-foreground">
                  À vérifier ({verifs.filter(Boolean).length}/{A_VERIFIER.length})
                </legend>
                {A_VERIFIER.map((v, k) => (
                  <label key={v} className="flex items-start gap-2 text-xs">
                    <input type="checkbox" className="mt-0.5" checked={verifs[k]} onChange={() => cocher(k)} />
                    <span className={verifs[k] ? "text-muted-foreground line-through" : undefined}>{v}</span>
                  </label>
                ))}
              </fieldset>
            </div>
        </aside>
        )}
      </div>
    </div>
  );
}
