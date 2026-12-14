import { DateLocale } from "@/components/ui/date-locale";
import type { Joueurs } from "@/lib/debug/joueurs";
import { playerName } from "@/lib/duel/display";

/**
 * Debug › Joueurs : qui joue en ce moment, et sous quel pseudo
 * (lib/debug/joueurs.ts). Lecture seule.
 */

const STATUTS: Record<string, string> = { playing: "en cours", finished: "finie", abandoned: "abandonnée" };
const quand = { dateStyle: "short", timeStyle: "short" } as const;
const noms = (joueurs: string[]) => joueurs.map(playerName).join(", ") || "—";

export function JoueursPanel({ parties, salons, pseudos }: Joueurs) {
  return (
    <div data-joueurs="" className="flex flex-col gap-8">
      <section>
        <h2 className="mb-1 text-xl font-black">Salons ouverts</h2>
        <p className="mb-3 text-xs text-muted-foreground">Ceux qui attendent leur lancement depuis moins d’une heure — « Rejoindre » ne propose pas les autres.</p>
        {salons.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun salon ouvert.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {salons.map((s) => (
              <li key={`${s.mode}-${s.code}`} className="candy-panel flex flex-wrap items-baseline gap-x-3 px-4 py-2.5 text-sm">
                <span className="font-black">{s.mode}</span>
                <code className="text-xs">{s.code}</code>
                <span className="min-w-0 flex-1">{noms(s.joueurs)}</span>
                <span className="text-xs text-muted-foreground">
                  <DateLocale ms={s.creeLe.getTime()} options={quand} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-xl font-black">Pseudos sans compte</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Les {pseudos.length} plus récents sur 30 jours, parties et séances confondues, salons compris : pour repérer un pseudo injurieux.
        </p>
        {pseudos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucun pseudo sans compte sur 30 jours.</p>
        ) : (
          <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {pseudos.map((p) => (
              <li key={p.pseudo} className="candy-panel flex items-baseline gap-2 px-4 py-2 text-sm">
                <span className="min-w-0 flex-1 truncate font-bold">{p.pseudo}</span>
                <span className="text-xs text-muted-foreground">
                  vu le <DateLocale ms={p.premiereFois.getTime()} options={quand} />
                  {p.identites > 1 && ` · ${p.identites} connexions`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-1 text-xl font-black">Dernières parties</h2>
        <p className="mb-3 text-xs text-muted-foreground">Multijoueur, Battle Royale et Entraînement, les {parties.length} plus récentes. Les séances ouvertes depuis le debug n’y sont pas.</p>
        {parties.length === 0 ? (
          <p className="text-sm text-muted-foreground">Aucune partie.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-3">Quand</th>
                <th className="py-1 pr-3">Mode</th>
                <th className="py-1 pr-3">État</th>
                <th className="py-1 pr-3">Abandons</th>
                <th className="py-1">À la table</th>
              </tr>
            </thead>
            <tbody>
              {parties.map((p) => (
                <tr key={p.id} className="border-t-2 border-border align-baseline">
                  <td className="py-1.5 pr-3 whitespace-nowrap text-xs text-muted-foreground">
                    <DateLocale ms={p.creeLe.getTime()} options={quand} />
                  </td>
                  <td className="py-1.5 pr-3 font-bold whitespace-nowrap">{p.mode}</td>
                  <td className="py-1.5 pr-3 whitespace-nowrap">{STATUTS[p.statut] ?? p.statut}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{p.abandons || ""}</td>
                  <td className="py-1.5">{noms(p.joueurs)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
