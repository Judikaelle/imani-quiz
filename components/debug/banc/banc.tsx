"use client";

import { type PointerEvent as ReactPointerEvent, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Apercu } from "@/components/debug/banc/apercu";
import { PanneauAnimations } from "@/components/debug/banc/panneau-animations";
import { PanneauChangements } from "@/components/debug/banc/panneau-changements";
import { PanneauApparence } from "@/components/debug/banc/panneau-apparence";
import { PanneauDuBloc } from "@/components/debug/banc/panneau-du-bloc";
import { PanneauBlocs } from "@/components/debug/banc/panneau-blocs";
import { PanneauMacarons } from "@/components/debug/banc/panneau-macarons";
import { PanneauProfils } from "@/components/debug/banc/panneau-profils";
import { Modale } from "@/components/ui/modale";
import { PanneauTemps } from "@/components/debug/banc/panneau-temps";
import { TableauDeLaPartie } from "@/components/debug/partie-editable";
import { ChoixDuRythme } from "@/components/quiz/choix-du-rythme";
import type { ReglageQuestion } from "@/lib/debug/reveal";
import { activeGroup, shownAt, stepAt } from "@/lib/duel/reveal-script";
import {
  depuisBrouillon,
  ecrireBrouillon,
  instantaneBrouillon,
  instantaneServeur,
  oublierBrouillon,
  sAbonnerAuBrouillon,
} from "@/lib/reveal/brouillon";
import { avancerDansLaBoucle, bornerBoucle, type Boucle } from "@/lib/reveal/boucle";
import { contextesDuProjecteur } from "@/lib/reveal/contexte";
import { differences } from "@/lib/reveal/difference";
import { macaronsRendus, type MacaronRendu } from "@/lib/reveal/macarons";
import { fabriquerPartie } from "@/lib/reveal/partie-fabriquee";
import { REGLAGE_ACTIF, type ReglageReveal } from "@/lib/reveal/reglage";
import { CAS, type NomDeCas } from "@/lib/reveal/cas";
import type { BlocDeScene, Vise } from "@/lib/reveal/vise";

const CHRONO_MS = 15_000;
/**
 * Un onglet par famille de réglage, et chacun dit ce qu'il contient.
 *
 * « Temps » avait fini par tout porter — les couleurs, les tailles, les
 * stickers — sous un nom qui n'en annonçait qu'une part. Un onglet nommé
 * « Temps » dans lequel se règle la teinte d'un joueur est un onglet qu'on
 * n'ouvre pas pour régler une teinte.
 */
// Les macarons n'ont plus d'onglet : ils sont un bloc de la scène comme les
// neuf autres, et leur catalogue se règle dans le panneau de ce bloc. Il y
// avait deux portes, et chacune masquait l'autre — cliquer un macaron ouvrait
// son emoji et son déclencheur sans sa taille, le choisir dans la liste
// ouvrait sa taille sans son emoji.
const ONGLETS = [
  ["blocs", "Blocs"],
  ["temps", "Temps"],
  ["apparence", "Apparence"],
  ["animations", "Animations"],
  ["changements", "Modifications"],
  ["profils", "Profils"],
] as const;
type Onglet = (typeof ONGLETS)[number][0];

/**
 * Le Banc : régler le projecteur en le regardant.
 *
 * Pour voir ce que fait un dixième de seconde sur un temps du reveal, il
 * fallait éditer le code, relancer, refabriquer une partie et retomber sur le
 * bon scénario. Trois minutes pour un dixième — à ce prix-là on ne règle pas,
 * on suppose.
 *
 * LA SCÈNE NE S'ARRÊTE PAS. Le curseur de temps se gratte pendant qu'on tourne
 * un nombre, et l'aperçu suit. Régler une sensation en la regardant s'arrêter
 * est ce qui faisait rater tous les réglages de sensation.
 *
 * LE BROUILLON SURVIT AU RECHARGEMENT. `next dev` en provoque un dès qu'on
 * touche un fichier, et perdre une heure de réglages à cause de ça arrive
 * une fois.
 *
 * OUTIL DE DÉVELOPPEMENT. La page /debug le cache aux comptes de démonstration,
 * et l'écriture des profils est refusée hors du poste local.
 */
export function Banc() {
  // Trois sources, dans cet ordre : ce qu'on est en train de régler, le
  // brouillon de la dernière fois, puis le profil que le jeu sert. Le
  // brouillon passe par un magasin externe — le lire dans un état initial
  // casserait l'hydratation, et dans un effet ferait cascader les rendus.
  const stocke = useSyncExternalStore(sAbonnerAuBrouillon, instantaneBrouillon, instantaneServeur);
  const repris = useMemo(() => depuisBrouillon(stocke), [stocke]);
  const [edite, setEdite] = useState<ReglageReveal | null>(null);
  const reglage = edite ?? repris ?? REGLAGE_ACTIF;
  // « Modifié » se mesure contre le dernier profil chargé ou enregistré, et
  // non contre « a-t-on touché à quelque chose » : revenir à la main sur la
  // valeur de départ doit éteindre le témoin, sans quoi il reste allumé pour
  // rien et on finit par ne plus le regarder.
  const [repere, setRepere] = useState(() => JSON.stringify(REGLAGE_ACTIF));
  const sale = JSON.stringify(reglage) !== repere;
  /**
   * Le profil de référence, relu depuis le repère.
   *
   * Le repère était gardé en chaîne — c'est ce qui rend la comparaison
   * « modifié ou non » immédiate — mais l'onglet des changements a besoin de
   * l'objet pour dire ce qui a bougé, et pour y remettre une valeur.
   */
  const reference = useMemo(() => JSON.parse(repere) as ReglageReveal, [repere]);

  const [cas, setCas] = useState<NomDeCas>("pari-perdu");
  /**
   * Une partie posée à la main, qui remplace le cas écrit d'avance.
   *
   * Les cas couvrent les situations remarquables, et c'est exactement leur
   * limite : le réglage qui coince est souvent celui d'une situation qu'aucun
   * cas ne décrit — deux justes dont l'un a mis dix secondes, une certitude
   * ratée en dernière question. On la pose alors soi-même, dans le tableau du
   * projecteur, sans quitter la scène des yeux.
   */
  const [surMesure, setSurMesure] = useState<ReglageQuestion[] | null>(null);
  const [fenetreDeLaPartie, setFenetreDeLaPartie] = useState(false);
  // On ouvre sur la question que le cas veut faire regarder, pas sur la
  // première : les cas commencent par un échauffement, et la dernière est
  // souvent une question de remplissage.
  const [index, setIndex] = useState(CAS["pari-perdu"].rang);
  const [t, setT] = useState(0);
  const [lecture, setLecture] = useState(false);
  /**
   * Le passage qu'on rejoue sans fin, et l'interrupteur qui le prend en compte.
   *
   * Deux états et non un : on marque un passage, on le regarde tourner, puis
   * on veut revoir la scène entière sans perdre la marque — l'interrupteur
   * suffit alors, et le passage attend.
   */
  const [boucle, setBoucle] = useState<Boucle | null>(null);
  /*
   * La marque est OUBLIÉE en changeant de question : un passage se désigne sur
   * un scénario, et le même intervalle tombe au milieu de rien sur le suivant.
   * L'interrupteur, lui, reste mis — la lecture boucle alors sur la scène
   * entière, ce qui est ce qu'on attend quand on vient d'arriver dessus.
   */
  const [enBoucle, setEnBoucle] = useState(false);
  const [onglet, setOnglet] = useState<Onglet>("temps");
  const [selMac, setSelMac] = useState(0);
  const [forcer, setForcer] = useState(false);
  // Même rôle que `forcer` pour un macaron : montrer pour pouvoir régler.
  const [stickerImpose, setStickerImpose] = useState(false);
  // Ce qu'un réglage survolé va changer, désigné sur la scène. Voir
  // lib/reveal/vise.ts : douze curseurs les uns sous les autres, et « la
  // révélation » ne dit pas où elle se trouve à l'écran.
  const [vise, setVise] = useState<Vise>(null);
  const scene = useRef<HTMLDivElement>(null);
  /**
   * Le bloc qu'on vient de cliquer sur la scène, s'il y en a un.
   *
   * Tant qu'il est posé, le panneau montre TOUT ce qui le touche au lieu des
   * familles de réglages. C'est l'autre façon de chercher : on ne descend plus
   * la liste en se demandant ce que chaque curseur fait, on désigne ce qui
   * traîne et on l'ajuste.
   */
  const [blocChoisi, setBlocChoisi] = useState<BlocDeScene | null>(null);

  const poser = useCallback((suite: ReglageReveal) => {
    setEdite(suite);
    ecrireBrouillon(suite);
  }, []);

  const partie: ReglageQuestion[] = useMemo(() => surMesure ?? CAS[cas].partie(), [surMesure, cas]);
  const questions = useMemo(() => fabriquerPartie(partie, reglage.temps, CHRONO_MS), [partie, reglage.temps]);
  const q = questions[Math.min(index, questions.length - 1)];

  // Raccourcir un temps peut rendre le curseur plus long que le scénario :
  // sans cette borne, l'aperçu resterait bloqué au-delà de la fin et
  // l'affichage annoncerait « 16,0 / 12,6 s ».
  const tBorne = Math.min(t, q.script.totalMs);
  const shown = shownAt(q.script, stepAt(q.script, tBorne));
  const contextes = contextesDuProjecteur(
    {
      correctsMien: partie.map((r) => (r.moi.ms === null ? null : r.moi.juste)),
      correctsSien: partie.map((r) => (r.lui.ms === null ? null : r.lui.juste)),
      index: Math.min(index, questions.length - 1),
      justeMien: q.facts.correctA,
      justeSien: q.facts.correctB,
      certitudeMien: q.facts.stakeA,
      certitudeSien: q.facts.stakeB,
      msMien: q.facts.msA,
      msSien: q.facts.msB,
      avantMien: q.avantMien,
      avantSien: q.avantSien,
      apresMien: q.apresMien,
      apresSien: q.apresSien,
      changementDeTete: q.changementDeTete,
      derniere: q.facts.last,
    },
    shown,
  );

  // Les temps que le scénario affiché emploie : le panneau éteint les autres,
  // qu'on tournerait sans rien voir bouger.
  const employes = useMemo(() => new Set(q.script.steps.map((s) => s.cle as string)), [q.script]);

  const macaronChoisi = reglage.macarons[selMac]?.id;
  const macarons = macaronsRendus(
    reglage.macarons,
    contextes,
    activeGroup(shown),
    forcer && macaronChoisi ? (id) => id === macaronChoisi : undefined,
  );

  /**
   * Le passage effectivement rejoué : celui qu'on a marqué, ou la scène
   * entière quand l'interrupteur est mis sans qu'aucun passage ne le soit.
   *
   * Borné à chaque rendu : le scénario change sous la boucle dès qu'on
   * raccourcit un temps ou qu'on passe à la question suivante.
   */
  const bouclee = useMemo(
    () => (enBoucle ? bornerBoucle(boucle ?? { debut: 0, fin: q.script.totalMs }, q.script.totalMs) : null),
    [enBoucle, boucle, q.script.totalMs],
  );

  // La lecture, au rythme réel — c'est celui qu'on juge.
  useEffect(() => {
    if (!lecture) return;
    let brut = 0;
    const tourner = (ts: number) => {
      if (brut === 0) brut = ts;
      const ecoule = ts - brut;
      brut = ts;
      setT((v) => {
        const pas = avancerDansLaBoucle(v, ecoule, q.script.totalMs, bouclee);
        if (!pas.continue) setLecture(false);
        return pas.t;
      });
      image = requestAnimationFrame(tourner);
    };
    let image = requestAnimationFrame(tourner);
    return () => cancelAnimationFrame(image);
  }, [lecture, q.script.totalMs, bouclee]);

  const tempsSuivant = useCallback(() => {
    const suivant = q.bornes.find((b) => b > tBorne + 1);
    setT(suivant ?? q.script.totalMs);
  }, [q, tBorne]);

  /**
   * Le temps d'avant.
   *
   * Depuis le début de CELUI qu'on regarde, et non depuis le curseur : à mi-
   * chemin d'un temps, on veut d'abord le revoir en entier. Un second appui
   * remonte alors au précédent, puisqu'on est posé sur son bord.
   */
  const tempsPrecedent = useCallback(() => {
    const bords = [...q.bornes].reverse();
    setT(bords.find((b) => b < tBorne - 1) ?? 0);
  }, [q, tBorne]);

  // Les gestes qu'on fait cent fois par soirée de réglage, au clavier.
  useEffect(() => {
    const auClavier = (e: KeyboardEvent) => {
      // Ce que l'élément focalisé a déjà traité ne se rejoue pas ici. La
      // bande de boucle répond à Espace, et sans cette ligne la même touche
      // marquait un passage ET avançait d'un temps — deux effets pour un
      // geste, dont un qu'on n'avait pas demandé. La liste de balises ne
      // suffisait pas : la bande est une commande, pas un champ.
      if (e.defaultPrevented) return;
      // Une fenêtre est modale : tant qu'elle est ouverte, R ne doit pas
      // relancer la scène derrière elle.
      if (fenetreDeLaPartie) return;
      const cible = e.target as HTMLElement | null;
      if (cible && ["INPUT", "SELECT", "TEXTAREA", "BUTTON"].includes(cible.tagName)) return;
      if (e.key === "r" || e.key === "R") { setT(0); setLecture(false); }
      if (e.key === "p" || e.key === "P") setLecture(false);
      if (e.key === "l" || e.key === "L") setEnBoucle((v) => !v);
      if (e.key === " ") { e.preventDefault(); tempsSuivant(); }
    };
    window.addEventListener("keydown", auClavier);
    return () => window.removeEventListener("keydown", auClavier);
  }, [tempsSuivant, tempsPrecedent, fenetreDeLaPartie]);

  /**
   * Attraper un macaron sur la scène.
   *
   * Le côté adverse est le miroir : y déplacer un macaron doit régler la
   * position de SON côté à lui, sinon le geste part dans la mauvaise
   * direction et on croit l'outil cassé.
   */
  const saisir = (m: MacaronRendu, e: ReactPointerEvent) => {
    const boite = scene.current?.getBoundingClientRect();
    if (!boite) return;
    const rang = reglage.macarons.findIndex((x) => x.id === m.id);
    if (rang === -1) return;
    setSelMac(rang);
    // Le même geste que pour les neuf autres blocs : on désigne, le panneau du
    // bloc s'ouvre. Il menait ailleurs — vers le seul catalogue — et l'on
    // réglait l'emoji d'un macaron sans pouvoir toucher à sa taille.
    setBlocChoisi("macarons");
    e.preventDefault();
    const cible = e.currentTarget as HTMLElement;
    cible.setPointerCapture(e.pointerId);
    let dernier: ReglageReveal | null = null;

    const bouger = (ev: PointerEvent) => {
      const brutX = ((ev.clientX - boite.left) / boite.width) * 100;
      const y = ((ev.clientY - boite.top) / boite.height) * 100;
      const x = m.cote === "sien" ? 100 - brutX : brutX;
      const borne = (v: number) => Math.round(Math.max(0, Math.min(100, v)));
      // Pendant le glisser, seul l'état de React bouge : écrire dans le
      // stockage à chaque image, c'est soixante écritures synchrones par
      // seconde, et le macaron traîne derrière le curseur.
      setEdite((prec) => {
        const socle = prec ?? reglage;
        dernier = {
          ...socle,
          macarons: socle.macarons.map((def, i) =>
            i === rang ? { ...def, position: { ...def.position, x: borne(x), y: borne(y) } } : def,
          ),
        };
        return dernier;
      });
    };
    const lacher = () => {
      cible.removeEventListener("pointermove", bouger);
      cible.removeEventListener("pointerup", lacher);
      // Le brouillon n'est écrit qu'une fois le macaron lâché.
      if (dernier) ecrireBrouillon(dernier);
    };
    cible.addEventListener("pointermove", bouger);
    cible.addEventListener("pointerup", lacher);
  };

  const bouton = "candy-btn bg-card px-3 py-1.5 text-[calc(0.7rem*var(--echelle-texte,1))]";
  // Compté ici plutôt que dans le témoin : la liste et le compte doivent
  // toujours dire la même chose.
  const combien = differences(reference, reglage).length;

  // `min-h-0` sur la grille ET sur ses deux colonnes : sans lui, une colonne
  // en `flex` refuse de rétrécir sous la taille de son contenu, et c'est la
  // page entière qui se met à défiler au lieu du seul panneau.

  return (
    <div className="grid min-h-0 flex-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem] 2xl:grid-cols-[minmax(0,1fr)_27rem]">
      <section className="flex min-h-0 min-w-0 flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-[calc(0.7rem*var(--echelle-texte,1))] font-bold text-muted-foreground">
            cas joué
            <select
              value={cas}
              onChange={(e) => { const n = e.target.value as NomDeCas; setSurMesure(null); setCas(n); setIndex(CAS[n].rang); setT(0); setLecture(false); setBoucle(null); }}
              className="rounded-lg border-[3px] border-border bg-card px-2 py-1 text-xs font-bold text-foreground disabled:opacity-40"
              disabled={surMesure !== null}
            >
              {Object.entries(CAS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={bouton} onClick={() => setFenetreDeLaPartie(true)}>
            {surMesure ? "partie sur mesure ✎" : "partie sur mesure…"}
          </button>
          {surMesure && (
            <button
              type="button"
              className={bouton}
              onClick={() => { setSurMesure(null); setIndex(CAS[cas].rang); setT(0); setLecture(false); setBoucle(null); }}
            >
              revenir aux cas
            </button>
          )}
          <div className="flex items-center gap-1">
            <button type="button" className={bouton} onClick={() => { setIndex((i) => Math.max(0, i - 1)); setT(0); setBoucle(null); }} disabled={index === 0}>
              ‹
            </button>
            <span className="font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
              question {Math.min(index, questions.length - 1) + 1}/{questions.length}
            </span>
            <button
              type="button"
              className={bouton}
              onClick={() => { setIndex((i) => Math.min(questions.length - 1, i + 1)); setT(0); setBoucle(null); }}
              disabled={index >= questions.length - 1}
            >
              ›
            </button>
          </div>
        </div>

        <Modale titre="La partie que la scène rejoue" ouverte={fenetreDeLaPartie} onFermer={() => setFenetreDeLaPartie(false)}>
          <p className="mb-4 text-xs text-muted-foreground">
            Ce que chaque personne a répondu, à quelle seconde et avec quelle confiance. La scène le rejoue
            aussitôt — les questions restent celles de la démonstration, seul le déroulé change.
          </p>
          <TableauDeLaPartie
            partie={surMesure ?? partie}
            onChange={(suite) => { setSurMesure(suite); setIndex((i) => Math.min(i, suite.length - 1)); setT(0); setLecture(false); }}
          />
        </Modale>

        <Apercu
          q={q}
          stickerImpose={stickerImpose}
          macarons={macarons}
          t={tBorne}
          onT={(ms) => { setT(ms); setLecture(false); }}
          boucle={boucle}
          onBoucle={(b) => { setBoucle(b); if (b) setEnBoucle(true); }}
          reglage={reglage}
          onVise={setVise}
          blocChoisi={blocChoisi}
          onBlocChoisi={setBlocChoisi}
          onSaisirMacaron={saisir}
          cadreRef={scene}
          vise={vise}
          questions={questions}
          index={Math.min(index, questions.length - 1)}
        />

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={bouton} onClick={() => { setT(0); setLecture(false); }} title="Relancer (R)">
            ⏮
          </button>
          <button
            type="button"
            className="candy-btn px-4 py-1.5 text-[calc(0.7rem*var(--echelle-texte,1))]"
            style={{ background: "var(--candy-magic)", borderColor: "#6f3fd0", color: "#150a2c" }}
            onClick={() => setLecture((v) => !v)}
          >
            {lecture ? "⏸ Pause" : "▶ Lire"}
          </button>
          <button type="button" className={bouton} onClick={tempsPrecedent} title="Temps précédent (flèche gauche)">
            ⏪
          </button>
          <button type="button" className={bouton} onClick={tempsSuivant} title="Temps suivant (flèche droite)">
            ⏭
          </button>
          {/*
            L'interrupteur de boucle, et non un bouton qui poserait la boucle :
            le passage se marque sur la bande, sous la piste. Ici on décide
            seulement si la lecture le respecte — de quoi comparer le passage
            seul et la scène entière sans perdre la marque.
          */}
          <button
            type="button"
            className="candy-btn px-3 py-1.5 text-[calc(0.7rem*var(--echelle-texte,1))]"
            aria-pressed={enBoucle}
            style={
              enBoucle
                ? { background: "var(--candy-magic)", borderColor: "#6f3fd0", color: "#150a2c" }
                : { background: "var(--card)", borderColor: "var(--border)" }
            }
            onClick={() => setEnBoucle((v) => !v)}
            title={boucle ? "Rejouer le passage marqué, sans fin (L)" : "Rejouer la scène sans fin (L)"}
          >
            🔁 {boucle ? "boucle" : "tout"}
          </button>
          {boucle && (
            <button type="button" className={bouton} onClick={() => setBoucle(null)} title="Oublier le passage marqué">
              ✕ marque
            </button>
          )}
          <span className="ml-auto text-[calc(0.65rem*var(--echelle-texte,1))] text-muted-foreground">
            <kbd className="rounded border border-border bg-card px-1 font-mono">Espace</kbd> lire ou mettre en pause ·{" "}
            <kbd className="rounded border border-border bg-card px-1 font-mono">←</kbd>{" "}
            <kbd className="rounded border border-border bg-card px-1 font-mono">→</kbd> temps précédent ou suivant ·{" "}
            <kbd className="rounded border border-border bg-card px-1 font-mono">R</kbd> relance ·{" "}
            <kbd className="rounded border border-border bg-card px-1 font-mono">L</kbd> boucle
          </span>
        </div>

        <ChoixDuRythme />
      </section>

      {/* Seul lui défile : c'est le seul endroit dont le contenu peut
          dépasser, un bloc pouvant porter une vingtaine de réglages. */}
      <aside className="flex min-h-0 min-w-0 flex-col gap-4 overflow-y-auto rounded-2xl border-[3px] border-border bg-card p-4">
        <div className={`flex items-center justify-between gap-2${blocChoisi ? " hidden" : ""}`}>
          <div className="flex flex-wrap gap-1.5">
            {ONGLETS.map(([id, nom]) => (
              <button
                key={id}
                type="button"
                onClick={() => setOnglet(id)}
                aria-pressed={onglet === id}
                className="rounded-lg border-2 px-2.5 py-1 text-[calc(0.7rem*var(--echelle-texte,1))] font-black"
                style={
                  onglet === id
                    ? { background: "var(--candy-magic)", borderColor: "#6f3fd0", color: "#150a2c" }
                    : { background: "var(--accent)", borderColor: "var(--border)", color: "var(--muted-foreground)" }
                }
              >
                {nom}
              </button>
            ))}
          </div>
          {/* Le témoin dit COMBIEN, et mène à la liste. Un point qui s'allume
              disait qu'on avait touché à quelque chose, sans dire à quoi — la
              question qu'on se pose au bout d'une heure. */}
          <button
            type="button"
            onClick={() => setOnglet("changements")}
            title={sale ? "voir ce qui a changé" : "rien n'a changé depuis le profil chargé"}
            className="flex shrink-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-[calc(0.65rem*var(--echelle-texte,1))] font-black"
            style={{ color: sale ? "var(--candy-magic)" : "var(--muted-foreground)" }}
          >
            <span className="size-2.5 rounded-full" style={{ background: "currentColor" }} />
            {sale ? combien : "au profil"}
          </button>
        </div>

        {blocChoisi && (
          <>
            <PanneauDuBloc
              bloc={blocChoisi}
              reglage={reglage}
              onChange={poser}
              clesDuScenario={q.script.steps.map((e) => e.cle)}
              onFermer={() => setBlocChoisi(null)}
              stickerImpose={stickerImpose}
              onStickerImpose={setStickerImpose}
            />
            {/* Le catalogue sous les réglages communs : ce que les macarons
                ont tous en commun d'abord — leur taille, leur balancement, où
                la bande se pose — puis celui qu'on désigne. */}
            {blocChoisi === "macarons" && (
              <PanneauMacarons
                reglage={reglage}
                onChange={poser}
                selection={selMac}
                onSelection={setSelMac}
                forcer={forcer}
                onForcer={setForcer}
                onVise={setVise}
              />
            )}
          </>
        )}
        {!blocChoisi && onglet === "blocs" && <PanneauBlocs reglage={reglage} onChoisir={setBlocChoisi} />}
        {!blocChoisi && onglet === "temps" && <PanneauTemps reglage={reglage} onChange={poser} onVise={setVise} employes={employes} vise={vise} />}
        {!blocChoisi && onglet === "apparence" && <PanneauApparence reglage={reglage} onChange={poser} />}
        {!blocChoisi && onglet === "animations" && <PanneauAnimations reglage={reglage} onChange={poser} />}
        {!blocChoisi && onglet === "changements" && (
          <PanneauChangements
            reference={reference}
            reglage={reglage}
            onChange={poser}
            onToutRemettre={() => poser(reference)}
          />
        )}
        {!blocChoisi && onglet === "profils" && (
          <PanneauProfils
            reglage={reglage}
            onCharger={(r) => { oublierBrouillon(); setEdite(r); setRepere(JSON.stringify(r)); }}
            sale={sale}
            onPropre={() => { oublierBrouillon(); setEdite(reglage); setRepere(JSON.stringify(reglage)); }}
          />
        )}
      </aside>
    </div>
  );
}
