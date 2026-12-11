"use client";

import { useEffect, useMemo, useState } from "react";
import { useLangue, useT } from "@/components/i18n/fournisseur-de-langue";
import { type ChangeKind, groupByKind, KIND_TONE, type Release } from "@/lib/changelog";
import { comptesDuJournal, DERNIERE_NOUVEAUTE, filtrerJournal } from "@/lib/changelog-filtre";
import { texteDuJournal } from "@/lib/changelog-texte";
import { LOCALE_INTL, type Langue } from "@/lib/i18n/langues";
import { marquerJournalVu } from "@/lib/settings";

const NATURES: ChangeKind[] = ["ajout", "changement", "correctif"];

// Le cadre suit la langue de l'interface ; les entrées du journal restent en français.
const dateLongue = (iso: string, langue: Langue) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString(LOCALE_INTL[langue], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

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
  compte,
  ton,
  etat,
  onBascule,
}: {
  libelle: string;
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
      <span className="font-mono text-[calc(0.65rem*var(--echelle-texte,1))] tabular-nums opacity-70">{compte}</span>
    </button>
  );
}

/**
 * Le journal, avec de quoi le trier.
 *
 * Vingt livraisons et soixante entrées : « qu'est-ce qui a été corrigé »
 * demandait de tout relire. Une rangée de pastilles sur la nature du
 * changement. Le journal reçu est déjà celui des joueurs
 * (`JOURNAL_DES_JOUEURS`) : ni coulisses, ni qui a livré, ni d'où.
 *
 * Composant de navigateur et non d'adresse, contrairement aux onglets du mode
 * debug : on trie en lisant, on revient en arrière trois fois de suite, et
 * chaque changement d'adresse rejouerait la transition d'écran de la page —
 * un fondu complet pour avoir décoché « Corrigé ».
 */
export function JournalFiltrable({ journal }: { journal: Release[] }) {
  const t = useT().pages.nouveautes;
  const langue = useLangue();
  const version = useT().menu.version;
  // On part de RIEN DE CHOISI, et tout est affiché : cliquer resserre.
  const [natures, setNatures] = useState<ReadonlySet<ChangeKind>>(() => new Set());

  // Ouvrir l'écran vaut lecture : la pastille du menu s'éteint. Dans un effet
  // et non au rendu — c'est une écriture dans un système extérieur, pas un
  // état de React.
  useEffect(() => marquerJournalVu(DERNIERE_NOUVEAUTE), []);

  const comptes = useMemo(() => comptesDuJournal(journal), [journal]);
  const visible = useMemo(() => filtrerJournal(journal, { natures }), [journal, natures]);
  const trie = natures.size > 0;

  const etat = <T,>(choisis: ReadonlySet<T>, valeur: T): EtatDePastille =>
    choisis.size === 0 ? "neutre" : choisis.has(valeur) ? "choisie" : "ecartee";

  const toutAfficher = () => setNatures(new Set());

  return (
    <>
      <div className="mb-7 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div role="group" aria-label={t.parNature} className="flex flex-wrap items-center gap-2">
          {NATURES.map((k) => (
            <Pastille
              key={k}
              libelle={t.natures[k]}
              compte={comptes.parNature[k]}
              ton={KIND_TONE[k]}
              etat={etat(natures, k)}
              onBascule={() => setNatures((s) => bascule(s, k))}
            />
          ))}
        </div>

        {trie && (
          <button type="button" onClick={toutAfficher} className="candy-btn bg-card px-3.5 py-1.5 text-xs">
            {t.toutAfficher}
          </button>
        )}
      </div>

      {visible.length === 0 ? (
        <p className="candy-card p-7 text-sm text-muted-foreground">
          {t.rienNeCorrespond}{" "}
          <button type="button" onClick={toutAfficher} className="font-black underline" style={{ color: "var(--candy-gold)" }}>
            {t.toutAfficher}
          </button>
          .
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {visible.map((release) => (
            // La clé est la VERSION et non la date : deux livraisons peuvent
            // partager un jour, et deux clés identiques feraient rendre
            // n'importe quoi.
            <section key={release.version} className="candy-card p-7">
              <div className="mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span
                  className="rounded-full border-[3px] px-3 py-0.5 text-xs font-black tabular-nums"
                  style={{ borderColor: "var(--candy-gold)", color: "var(--candy-gold)" }}
                >
                  {version(release.version)}
                </span>
                {/* Le journal arrive dans la langue de la page (JOURNAL_PAR_LANGUE) : il en hérite la voix. */}
                <h2 className="text-xl font-black">
                  {release.title}
                </h2>
                {/* La date seule : l'heure et qui a livré, d'où, ne
                    regardent que le chantier (Pierre, 10 décembre 2026). */}
                <time dateTime={release.date} className="text-xs text-muted-foreground">
                  {dateLongue(release.date, langue)}
                </time>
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
                      {t.natures[groupe.kind]}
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
