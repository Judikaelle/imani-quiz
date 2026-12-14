"use client";

import { DateLocale } from "@/components/ui/date-locale";
import { useTransition } from "react";
import { viderErreursAction } from "@/app/debug/actions";
import type { ErreurJournalisee } from "@/lib/erreurs/journal";
import { Bloc, PETIT_BOUTON } from "./coque";

/**
 * Les dernières erreurs rencontrées, toutes machines confondues.
 *
 * Elles n'existaient que dans le journal de l'hébergeur, ce qui suppose d'aller
 * le consulter — donc de savoir qu'il s'est passé quelque chose. Ici, un coup
 * d'œil suffit à répondre à « ça a planté chez Tony hier soir ».
 *
 * La pile est repliée : c'est la ligne qui compte, la pile ne sert qu'une fois
 * qu'on a décidé de creuser.
 */
export function JournalErreurs({ erreurs, total }: { erreurs: ErreurJournalisee[]; total: number }) {
  const [enCours, demarrer] = useTransition();

  return (
    <Bloc
      titre="Erreurs remontées"
      nb={erreurs.length > 0 ? `${total} au journal, les ${erreurs.length} plus récentes` : undefined}
      entete={
        erreurs.length > 0 && (
          <button type="button" disabled={enCours} onClick={() => demarrer(async () => void (await viderErreursAction()))} className={`ml-auto ${PETIT_BOUTON}`}>
            {enCours ? "…" : "Vider le journal"}
          </button>
        )
      }
    >
      {erreurs.length === 0 ? (
        <p className="px-[18px] py-6 text-(--doux)">
          Aucune erreur remontée. C&apos;est bon signe — et si ça ne l&apos;est pas, c&apos;est que le rapport lui-même ne part plus.
        </p>
      ) : (
        <ul>
          {erreurs.map((e) => (
            <li key={e.id} className="border-t border-(--trait) px-[18px] py-2.5 first:border-t-0">
              <details>
                <summary className="cursor-pointer list-none">
                  <span className="flex flex-wrap items-baseline gap-x-2.5">
                    {/* « serveur · » : PREFIXE_SERVEUR, que ce composant client ne va pas chercher dans un module qui parle à la base. */}
                    <span className={e.ou.startsWith("serveur · ") ? "font-semibold text-(--rouge)" : "font-semibold text-(--rose)"}>{e.ou}</span>
                    <span className="min-w-0 flex-1 truncate">{e.message}</span>
                    <span className="font-mono text-xs text-(--pale)">
                      {e.username} · <DateLocale ms={e.createdAt.getTime()} options={{ dateStyle: "short", timeStyle: "medium" }} />
                    </span>
                  </span>
                </summary>
                <div className="mt-2 flex flex-col gap-1 border-t border-(--trait) pt-2 font-mono text-xs text-(--doux)">
                  {e.digest && <p>réf. {e.digest}</p>}
                  {e.agent && <p className="truncate">{e.agent}</p>}
                  {e.pile && <pre className="overflow-x-auto break-words whitespace-pre-wrap">{e.pile}</pre>}
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Bloc>
  );
}
