"use client";

import Link from "next/link";
import { type ReactNode, useState, useSyncExternalStore } from "react";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { DateLocale } from "@/components/ui/date-locale";
import { dateLisible, FUSEAU_DU_SERVEUR } from "@/lib/heure-locale";
import { depuisLHistorique } from "@/lib/nav/routes";
import { NAV_FORWARD } from "@/lib/nav/transition";
import type { Dictionnaire } from "@/lib/i18n/fr";
import { type LigneDHistoire, type ModeDHistoire, MODES_DE_L_HISTORIQUE, parJour, type Ton } from "@/lib/stats/historique";

/** Rien à écouter : le fuseau d'un navigateur ne change pas en cours de visite. */
const immobile = () => () => {};

const TEINTE_DU_MODE: Record<ModeDHistoire, string> = {
  multi: "var(--candy-p2)",
  playoffs: "var(--candy-p2)",
  royale: "var(--candy-gold)",
  entrainement: "var(--candy-win)",
  duel: "var(--candy-magic)",
};

const TEINTE_DU_TON: Record<Ton, string> = {
  victoire: "var(--candy-win)",
  defaite: "var(--candy-lose)",
  nul: "var(--candy-gold)",
  neutre: "var(--muted)",
  "en-cours": "var(--candy-gold)",
};

const trait = { fill: "none", stroke: "var(--candy-ink)", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Le pictogramme d'un mode, dans sa pastille. */
const PICTO: Record<ModeDHistoire, ReactNode> = {
  multi: (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...trait}>
      <circle cx="8" cy="9" r="3" />
      <circle cx="16" cy="9" r="3" />
      <path d="M3 19c1-3 3-4 5-4s4 1 5 4M11 19c1-3 3-4 5-4s4 1 5 4" />
    </svg>
  ),
  playoffs: (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...trait}>
      <path d="M7 4h10v4a5 5 0 0 1-10 0z" />
      <path d="M12 13v4M8 20h8" />
    </svg>
  ),
  royale: (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...trait}>
      <path d="M4 18l2-10 4 4 2-6 2 6 4-4 2 10z" />
    </svg>
  ),
  entrainement: (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...trait}>
      <path d="M5 5h10l4 4v10H5z" />
      <path d="M9 13l2 2 4-4" />
    </svg>
  ),
  duel: (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" {...trait}>
      <path d="M5 19L19 5M14 5h5v5M10 19H5v-5" />
    </svg>
  ),
};

type Textes = Dictionnaire["collection"]["parties"];

/** Ce qu'une ligne dit à gauche, mis en phrase dans la langue de qui lit. */
function intitule(titre: LigneDHistoire["titre"], c: Textes): string {
  switch (titre.code) {
    case "multi":
      return c.intitules.multi(titre.joueurs);
    case "royale":
      return c.intitules.royale(titre.joueurs);
    case "playoffs":
      return c.intitules.playoffs(titre.bo, titre.adversaire);
    case "playoffs-table":
      return c.intitules.playoffsTable(titre.bo, titre.joueurs);
    case "duel":
      return c.intitules.duel(titre.adversaire);
    case "entrainement":
      return c.intitules.entrainement;
  }
}

function soustitre(sous: LigneDHistoire["sousTitre"], c: Textes): string {
  switch (sous.code) {
    case "matiere":
      return sous.nom;
    case "manches":
      return c.manches;
    case "seance":
      return c.seance(sous.nom, sous.questions);
  }
}

function resultatDe(r: LigneDHistoire["resultat"], c: Textes): string {
  switch (r.code) {
    case "rang":
      return c.rang(r.rang, r.sur);
    case "score": {
      const score = c.score(r.moi, r.autre);
      return r.issue ? `${c.issues[r.issue]} ${score}` : score;
    }
    case "seance":
      return c.seanceFinie(r.justes, r.repondues);
    case "a-reprendre":
      return c.aReprendre;
  }
}

/**
 * L'onglet Parties : tout ce qu'on a joué, par jour, filtrable par mode —
 * voir lib/stats/historique.ts.
 *
 * Les jours se comptent dans le fuseau de qui lit : le serveur ne le connaît
 * pas, et une partie jouée à 0 h 30 tombait la veille. Même mécanique que
 * `DateLocale` : le rendu serveur et l'hydratation comptent à l'heure de
 * Paris, puis le navigateur recompte d'un seul geste dans le sien.
 */
export function ListeDesParties({ lignes }: { lignes: LigneDHistoire[] }) {
  const t = useT();
  const langue = useLangue();
  const c = t.collection.parties;
  const [filtre, setFiltre] = useState<ModeDHistoire | "tout">("tout");
  const fuseau = useSyncExternalStore(
    immobile,
    () => undefined,
    () => FUSEAU_DU_SERVEUR,
  );
  // Lu une fois : « aujourd'hui » ne change pas pendant qu'on lit la liste.
  const [maintenant] = useState(() => Date.now());

  if (lignes.length === 0) {
    return <p className="text-sm text-muted-foreground">{c.vide}</p>;
  }

  const jourDe = (ms: number) => dateLisible(ms, { year: "numeric", month: "2-digit", day: "2-digit" }, fuseau, langue);
  const aujourdhui = jourDe(maintenant);
  const hier = jourDe(maintenant - 86_400_000);
  const nomDuJour = (ms: number, cle: string) =>
    cle === aujourdhui
      ? c.aujourdhui
      : cle === hier
        ? c.hier
        : dateLisible(ms, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, fuseau, langue);

  const modes = MODES_DE_L_HISTORIQUE.map((mode) => ({ mode, libelle: c.modes[mode], nombre: lignes.filter((l) => l.mode === mode).length })).filter(
    (m) => m.nombre > 0,
  );
  const vues = filtre === "tout" ? lignes : lignes.filter((l) => l.mode === filtre);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-2" role="group" aria-label={c.filtrer}>
        {[{ mode: "tout" as const, libelle: c.tout, nombre: lignes.length }, ...modes].map((m) => (
          <button
            key={m.mode}
            type="button"
            aria-pressed={filtre === m.mode}
            onClick={() => setFiltre(m.mode)}
            className="h-9 rounded-full border-2 border-foreground/15 px-3.5 text-sm font-bold transition-colors"
            style={filtre === m.mode ? { background: "var(--foreground)", color: "var(--background)", borderColor: "var(--foreground)" } : { color: "var(--muted-foreground)" }}
          >
            {m.libelle} · {m.nombre}
          </button>
        ))}
      </div>

      {parJour(vues, jourDe).map(({ jour, lignes: duJour }) => (
        <section key={jour} className="flex flex-col gap-2.5" aria-label={nomDuJour(duJour[0].quand, jour)}>
          <h3 className="text-xs font-black uppercase tracking-[0.16em] text-muted-foreground">{nomDuJour(duJour[0].quand, jour)}</h3>
          <ul className="flex flex-col gap-2.5">
            {duJour.map((l) => (
              <li key={l.cle} data-partie={l.mode}>
                <LigneDePartie l={l} t={t} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function LigneDePartie({ l, t }: { l: LigneDHistoire; t: Dictionnaire }) {
  const c = t.collection.parties;
  const { titre, sousTitre, resultat } = l;
  const contenu = (
    <>
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl" style={{ background: TEINTE_DU_MODE[l.mode] }}>
        {PICTO[l.mode]}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-black">{intitule(titre, c)}</span>
        <span className="truncate text-xs font-semibold text-muted-foreground">{soustitre(sousTitre, c)}</span>
      </span>
      <span
        className="inline-flex h-8 shrink-0 items-center rounded-full px-3.5 text-sm font-black"
        style={{ background: TEINTE_DU_TON[l.ton], color: "var(--candy-ink)" }}
      >
        {resultatDe(resultat, c)}
      </span>
      <span className="hidden w-12 shrink-0 text-right font-mono text-xs font-bold text-muted-foreground sm:block">
        <DateLocale ms={l.quand} options={{ hour: "2-digit", minute: "2-digit" }} />
      </span>
      <span aria-hidden="true" className="w-3 shrink-0 text-muted-foreground">
        {l.lien ? "›" : ""}
      </span>
    </>
  );
  const classe = "candy-card flex items-center gap-4 px-4 py-3";
  return l.lien ? (
    <Link href={depuisLHistorique(l.lien)} transitionTypes={[NAV_FORWARD]} className={`${classe} transition hover:opacity-80`}>
      {contenu}
    </Link>
  ) : (
    <div className={classe}>{contenu}</div>
  );
}
