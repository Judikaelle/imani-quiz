"use client";

import { useMemo, useState } from "react";
import { type ChangeKind, groupByKind, KIND_LABEL, KIND_ORDER, KIND_TONE, type Release } from "@/lib/changelog";
import { comptesDuJournal } from "@/lib/changelog-filtre";
import { texteDuJournal } from "@/lib/changelog-texte";
import { journalDuChantier } from "@/lib/debug/journal";

const dateLongue = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Debug › Journal : lib/changelog.ts en entier — version, date, heure, qui a
 * poussé, et les coulisses que l'écran des joueurs tait, marquées comme
 * telles. On le lit à deux, à deux fuseaux d'écart, pour savoir ce que
 * l'autre a fait.
 *
 * Le tri vit dans le composant et non dans l'adresse, comme celui des
 * joueurs : on coche et décoche en lisant. Ouvrir cet écran ne vaut pas
 * lecture des Nouveautés — la pastille du menu des joueurs n'en sait rien.
 */
export function JournalDuChantier({ journal }: { journal: Release[] }) {
  // Rien de choisi : tout est affiché, et cliquer resserre (lib/changelog-filtre.ts).
  const [natures, setNatures] = useState<ReadonlySet<ChangeKind>>(() => new Set());
  const [coulisses, setCoulisses] = useState(true);
  // Trois cents livraisons font cent mille pixels : les trente dernières, et le reste à la demande.
  const [tout, setTout] = useState(false);

  const comptes = useMemo(() => comptesDuJournal(journalDuChantier(journal, { natures: new Set(), coulisses })), [journal, coulisses]);
  const visible = useMemo(() => journalDuChantier(journal, { natures, coulisses }), [journal, natures, coulisses]);

  const basculer = (k: ChangeKind) =>
    setNatures((s) => {
      const suite = new Set(s);
      if (!suite.delete(k)) suite.add(k);
      return suite;
    });

  return (
    <div data-journal-du-chantier="">
      <div className="mb-7 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Par nature" className="flex flex-wrap items-center gap-2">
          {KIND_ORDER.map((k) => {
            const choisie = natures.has(k);
            const ecartee = natures.size > 0 && !choisie;
            return (
              <button
                key={k}
                type="button"
                onClick={() => basculer(k)}
                aria-pressed={choisie}
                className="candy-btn flex items-baseline gap-2 px-3.5 py-1.5 text-xs"
                style={
                  choisie
                    ? { background: KIND_TONE[k], borderColor: "var(--candy-ink)", color: "var(--candy-ink)" }
                    : { background: "var(--card)", borderColor: KIND_TONE[k], opacity: ecartee ? 0.45 : 1 }
                }
              >
                <span className="font-black">{KIND_LABEL[k]}</span>
                <span className="font-mono tabular-nums opacity-70">{comptes.parNature[k]}</span>
              </button>
            );
          })}
        </div>
        <label className="ml-4 flex items-center gap-2 text-xs font-bold">
          <input type="checkbox" checked={coulisses} onChange={(e) => setCoulisses(e.target.checked)} />
          Montrer les coulisses
        </label>
        <span className="ml-auto text-xs text-muted-foreground">{visible.length} livraisons</span>
      </div>

      {visible.length === 0 ? (
        <p className="candy-card p-7 text-sm text-muted-foreground">Rien ne correspond à ce tri.</p>
      ) : (
        <div className="flex flex-col gap-5">
          {(tout ? visible : visible.slice(0, 30)).map((release) => (
            <section key={release.version} className="candy-card p-5">
              <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span
                  className="rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums"
                  style={{ borderColor: "var(--candy-gold)", color: "var(--candy-gold)" }}
                >
                  {release.version}
                </span>
                <h2 className="text-[15px] font-semibold">{release.title}</h2>
                <span className="text-xs text-muted-foreground">
                  <time dateTime={release.date}>{dateLongue(release.date)}</time>
                  {release.heure && ` à ${release.heure}`} · {release.pousseur}
                </span>
              </div>
              <div className="flex flex-col gap-4">
                {groupByKind(release.entries).map((groupe) => (
                  <div key={groupe.kind} className="flex gap-3.5">
                    <span
                      className="mt-0.5 w-20 shrink-0 text-right text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider"
                      style={{ color: KIND_TONE[groupe.kind] }}
                    >
                      {KIND_LABEL[groupe.kind]}
                    </span>
                    <ul className="flex min-w-0 flex-col gap-3">
                      {groupe.entries.map((entry) => (
                        <li key={entry.text} className="text-sm leading-relaxed text-muted-foreground">
                          {entry.coulisses && (
                            <span className="mr-2 rounded-full border-2 border-border px-2 py-px text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider">
                              coulisses
                            </span>
                          )}
                          {texteDuJournal(entry.text)}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
          {!tout && visible.length > 30 && (
            <button type="button" onClick={() => setTout(true)} className="candy-btn self-center bg-card px-4 py-2 text-sm">
              Afficher les {visible.length - 30} livraisons plus anciennes
            </button>
          )}
        </div>
      )}
    </div>
  );
}
