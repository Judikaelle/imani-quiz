"use client";

import { useMemo, useState } from "react";
import { type ChangeKind, groupByKind, KIND_LABEL, KIND_TONE, LIEUX, type Pousseur, type Release } from "@/lib/changelog";
import { comptesDuJournal, filtrerJournal } from "@/lib/changelog-filtre";
import { texteDuJournal } from "@/lib/changelog-texte";

const POUSSEURS: Pousseur[] = ["Tony", "Pierre"];
const NATURES: ChangeKind[] = ["ajout", "changement", "correctif"];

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
 * Une pastille de tri, allumée ou éteinte.
 *
 * Éteinte, elle garde sa couleur en bordure : sans elle on ne saurait pas
 * qu'en l'allumant on obtiendra du vert, et il faudrait essayer pour voir.
 */
function Pastille({
  libelle,
  detail,
  compte,
  ton,
  actif,
  onBascule,
}: {
  libelle: string;
  detail?: string;
  compte: number;
  ton: string;
  actif: boolean;
  onBascule: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onBascule}
      aria-pressed={actif}
      className="candy-btn flex items-baseline gap-2 px-3.5 py-1.5 text-xs transition-opacity"
      style={
        actif
          ? { background: ton, borderColor: "var(--candy-ink)", color: "var(--candy-ink)" }
          : { background: "var(--card)", borderColor: ton, color: "var(--muted-foreground)", opacity: 0.7 }
      }
    >
      <span className="font-black">{libelle}</span>
      {detail && <span className="font-semibold opacity-70">{detail}</span>}
      <span className="font-mono text-[0.65rem] tabular-nums opacity-70">{compte}</span>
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
  const [pousseurs, setPousseurs] = useState<ReadonlySet<Pousseur>>(() => new Set(POUSSEURS));
  const [natures, setNatures] = useState<ReadonlySet<ChangeKind>>(() => new Set(NATURES));

  const comptes = useMemo(() => comptesDuJournal(journal), [journal]);
  const visible = useMemo(() => filtrerJournal(journal, { pousseurs, natures }), [journal, pousseurs, natures]);
  const trie = pousseurs.size < POUSSEURS.length || natures.size < NATURES.length;

  const toutAfficher = () => {
    setPousseurs(new Set(POUSSEURS));
    setNatures(new Set(NATURES));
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
              actif={pousseurs.has(p)}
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
              actif={natures.has(k)}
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
          Rien ne correspond à ce tri. Rallume une pastille, ou{" "}
          <button type="button" onClick={toutAfficher} className="font-black underline" style={{ color: "var(--candy-gold)" }}>
            affiche tout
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
                      className="mt-0.5 w-20 shrink-0 text-right text-[0.65rem] font-black uppercase tracking-wider"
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
