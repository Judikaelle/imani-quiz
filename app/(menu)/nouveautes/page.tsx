import { ViewTransition } from "react";
import { CHANGELOG, groupByKind, KIND_LABEL, KIND_TONE, LIEUX, VERSION } from "@/lib/changelog";
import { texteDuJournal } from "@/lib/changelog-texte";
import { navTransition } from "@/lib/nav/transition";

/**
 * Ce qui a changé dans le jeu, lisible depuis le menu.
 *
 * Le journal vient du code (lib/changelog.ts) et part donc avec le
 * déploiement : ce qu'on lit ici correspond toujours à ce qu'on a sous les
 * doigts, ce qu'un journal en base ne garantirait pas.
 */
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

export default function NouveautesPage() {
  return (
    <ViewTransition {...navTransition}>
      <div className="relative z-10 mx-auto w-full max-w-4xl px-10 py-10">
        <div className="mb-8 flex flex-wrap items-baseline gap-x-6 gap-y-2">
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>
            Nouveautés
          </h1>
          {/* La v1 est le repère : elle sera atteinte quand tous les modes de
              jeu prévus seront jouables. Le dire évite de lire « v0.30 » comme
              un jeu inachevé plutôt que comme un jeu en route. */}
          <p className="text-sm text-muted-foreground">
            Version {VERSION} — la v1 sera là quand tous les modes de jeu le seront.
          </p>
        </div>

        <div className="flex flex-col gap-6">
          {CHANGELOG.map((release) => (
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
      </div>
    </ViewTransition>
  );
}
