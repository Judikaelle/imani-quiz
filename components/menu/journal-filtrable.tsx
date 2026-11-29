"use client";

import { useEffect, useMemo, useState } from "react";
import {
  type ChangeKind,
  groupByKind,
  KIND_LABEL,
  KIND_TONE,
  LIEUX,
  type Pousseur,
  type Release,
  VERSION,
} from "@/lib/changelog";
import { comptesDuJournal, filtrerJournal } from "@/lib/changelog-filtre";
import { texteDuJournal } from "@/lib/changelog-texte";
import { marquerJournalVu } from "@/lib/settings";

const POUSSEURS: Pousseur[] = ["Tony", "Pierre"];
const NATURES: ChangeKind[] = ["ajout", "changement", "correctif"];

// Le journal reste en français, quelle que soit la langue de l'interface.
const dateLongue = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

/**
 * « 19:54 » devient « 19 h 54 », comme on l'écrit et comme on le lit.
 *
 * Pas de `toLocaleTimeString` : l'heure du journal est déjà celle du fuseau de
 * qui a poussé, et la remettre dans un fuseau la décalerait — un joueur en
 * ailleurs lirait 23 h 54 pour une poussée faite à 19 h 54 ailleurs.
 */
const heureLongue = (hhmm: string) => hhmm.replace(":", " h ");

/** Bascule un élément d'un ensemble, sans le modifier en place. */
function bascule<T>(ensemble: ReadonlySet<T>, valeur: T): Set<T> {
  const suite = new Set(ensemble);
  if (!suite.delete(valeur)) suite.add(valeur);
  return suite;
}

/**
 * Une pastille de tri, dans l'un de trois états.
 *
 * TROIS ET NON DEUX, et c'est ce qui rend le tri lisible. Tant qu'on n'a rien
 * choisi dans une rangée, toutes ses pastilles sont NEUTRES — tout est
 * affiché, aucune n'est ni retenue ni écartée. Dès qu'une est choisie, elle
 * s'allume et ses voisines s'éteignent : la rangée dit alors qu'elle resserre.
 *
 * Avec deux états seulement, une rangée sans choix aurait eu l'air
 * entièrement éteinte, donc d'avoir tout masqué — alors qu'elle montre tout.
 *
 * Sa couleur reste en bordure quel que soit l'état : sans elle on ne saurait
 * pas qu'en choisissant « Nouveau » on obtiendra du vert, et il faudrait
 * essayer pour voir.
 */
type EtatDePastille = "neutre" | "choisie" | "ecartee";

function Pastille({
  libelle,
  detail,
  compte,
  ton,
  etat,
  onBascule,
}: {
  libelle: string;
  detail?: string;
  compte: number;
  ton: string;
  etat: EtatDePastille;
  onBascule: () => void;
}) {
  const style =
    etat === "choisie"
      ? { background: ton, borderColor: "var(--candy-ink)", color: "var(--candy-ink)" }
      : {
          background: "var(--card)",
          borderColor: ton,
          color: etat === "neutre" ? "var(--foreground)" : "var(--muted-foreground)",
          opacity: etat === "ecartee" ? 0.45 : 1,
        };
  return (
    <button
      type="button"
      onClick={onBascule}
      aria-pressed={etat === "choisie"}
      className="candy-btn flex items-baseline gap-2 px-3.5 py-1.5 text-xs transition-opacity"
      style={style}
    >
      <span className="font-black">{libelle}</span>
      {detail && <span className="font-semibold opacity-70">{detail}</span>}
      <span className="font-mono text-[calc(0.65rem*var(--echelle-texte,1))] tabular-nums opacity-70">{compte}</span>
    </button>
  );
}

/**
 * Le journal, avec de quoi le trier.
 *
 * Vingt livraisons et soixante entrées : « qu'est-ce que Pierre a corrigé
 * cette semaine » demandait de tout relire. Deux rangées de pastilles, l'une
 * sur qui a livré, l'autre sur la nature du changement.
 *
 * Composant de navigateur et non d'adresse, contrairement aux onglets du mode
 * debug : on trie en lisant, on revient en arrière trois fois de suite, et
 * chaque changement d'adresse rejouerait la transition d'écran de la page —
 * un fondu complet pour avoir décoché « Corrigé ».
 */
export function JournalFiltrable({ journal }: { journal: Release[] }) {
  // On part de RIEN DE CHOISI, et tout est affiché : cliquer resserre. C'est
  // le geste attendu d'un filtre — pour ne voir que les livraisons de Pierre,
  // on clique « Pierre », pas « Tony » pour l'éteindre.
  const [pousseurs, setPousseurs] = useState<ReadonlySet<Pousseur>>(() => new Set());
  const [natures, setNatures] = useState<ReadonlySet<ChangeKind>>(() => new Set());

  // Ouvrir l'écran vaut lecture : la pastille du menu s'éteint. Dans un effet
  // et non au rendu — c'est une écriture dans un système extérieur, pas un
  // état de React.
  useEffect(() => marquerJournalVu(VERSION), []);

  const comptes = useMemo(() => comptesDuJournal(journal), [journal]);
  const visible = useMemo(() => filtrerJournal(journal, { pousseurs, natures }), [journal, pousseurs, natures]);
  const trie = pousseurs.size > 0 || natures.size > 0;

  const etat = <T,>(choisis: ReadonlySet<T>, valeur: T): EtatDePastille =>
    choisis.size === 0 ? "neutre" : choisis.has(valeur) ? "choisie" : "ecartee";

  const toutAfficher = () => {
    setPousseurs(new Set());
    setNatures(new Set());
  };

  return (
    <>
      <div className="mb-7 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label="Trier par personne" className="flex flex-wrap items-center gap-2">
          {POUSSEURS.map((p) => (
            <Pastille
              key={p}
              libelle={p}
              detail={LIEUX[p]}
              compte={comptes.parPousseur[p]}
              ton="var(--candy-gold)"
              etat={etat(pousseurs, p)}
              onBascule={() => setPousseurs((s) => bascule(s, p))}
            />
          ))}
        </div>

        <div role="group" aria-label="Trier par nature" className="flex flex-wrap items-center gap-2">
          {NATURES.map((k) => (
            <Pastille
              key={k}
              libelle={KIND_LABEL[k]}
              compte={comptes.parNature[k]}
              ton={KIND_TONE[k]}
              etat={etat(natures, k)}
              onBascule={() => setNatures((s) => bascule(s, k))}
            />
          ))}
        </div>

        {trie && (
          <button type="button" onClick={toutAfficher} className="candy-btn bg-card px-3.5 py-1.5 text-xs">
            Tout afficher
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="candy-card p-7 text-sm text-muted-foreground">
          Rien ne correspond à ce croisement — par exemple une nature qui ne figure pas chez la personne choisie.{" "}
          <button type="button" onClick={toutAfficher} className="font-black underline" style={{ color: "var(--candy-gold)" }}>
            Tout afficher
          </button>
          .
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {visible.map((release) => (
            // La clé est la VERSION et non la date : deux livraisons peuvent
            // partager un jour — à deux fuseaux d'écart, un soir ailleurs est
            // déjà le lendemain en ailleurs — et deux clés identiques feraient
            // rendre n'importe quoi.
            <section key={release.version} className="candy-card p-7">
              <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span
                  className="rounded-full border-[3px] px-3 py-0.5 text-xs font-black tabular-nums"
                  style={{ borderColor: "var(--candy-gold)", color: "var(--candy-gold)" }}
                >
                  v{release.version}
                </span>
                <h2 className="text-xl font-black">{release.title}</h2>
                <time
                  dateTime={release.heure ? `${release.date}T${release.heure}` : release.date}
                  className="text-xs text-muted-foreground"
                >
                  {dateLongue(release.date)}
                  {release.heure && ` à ${heureLongue(release.heure)}`}
                </time>
                {/* Qui l'a poussée, et d'où. Le journal évite d'avoir à ouvrir
                    git pour savoir à qui poser une question sur une version —
                    et le lieu donne son fuseau à l'heure, sans quoi « 00 h 15 »
                    ne dit pas s'il s'agit d'une nuit blanche. */}
                <span className="text-xs text-muted-foreground">
                  par {release.pousseur}, depuis {LIEUX[release.pousseur]}
                </span>
              </div>

              {/* Groupé par nature : le neuf, puis le modifié, puis le
                  corrigé. Une livraison de vingt lignes se parcourt autrement
                  quand les trois ne s'entremêlent plus. L'étiquette ne se
                  répète alors qu'en tête de groupe. */}
              <div className="flex flex-col gap-5">
                {groupByKind(release.entries).map((groupe) => (
                  <div key={groupe.kind} className="flex gap-3.5">
                    {/* Largeur fixe : les étiquettes alignées laissent lire la
                        colonne de texte comme un paragraphe, pas comme un tableau. */}
                    <span
                      className="mt-0.5 w-20 shrink-0 text-right text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider"
                      style={{ color: KIND_TONE[groupe.kind] }}
                    >
                      {KIND_LABEL[groupe.kind]}
                    </span>
                    {/* Une puce par entrée, à la couleur de sa nature. Sans
                        elle, trois paragraphes de six lignes se lisaient comme
                        un seul bloc : on voyait où le groupe commençait, pas
                        où chaque changement finissait. */}
                    <ul className="flex min-w-0 flex-col gap-3">
                      {groupe.entries.map((entry) => (
                        <li key={entry.text} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                          <span
                            aria-hidden="true"
                            className="mt-2 size-1.5 shrink-0 rounded-full"
                            style={{ background: KIND_TONE[groupe.kind] }}
                          />
                          <span className="min-w-0">{texteDuJournal(entry.text)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
