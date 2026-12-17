import { DateLocale } from "@/components/ui/date-locale";
import { estDouteux } from "@/lib/auth/grossierete";
import type { Joueurs } from "@/lib/debug/joueurs";
import { Bloc, EnTete } from "./coque";
import { EffacerUnPseudo } from "./effacer-un-pseudo";
import { LienJoueur, LiensJoueurs } from "./lien-joueur";

/**
 * Debug › Joueurs et parties : les salons ouverts, les pseudos des invités —
 * qu'on efface d'ici s'ils ne vont pas —, et les dernières parties
 * (lib/debug/joueurs.ts). Lecture seule, sauf l'effacement.
 */

const STATUTS: Record<string, string> = { playing: "en cours", finished: "finie", abandoned: "abandonnée" };
const quand = { dateStyle: "short", timeStyle: "short" } as const;
const TH = "px-[18px] pt-2.5 pb-1.5 text-left text-[12.5px] font-medium text-(--pale)";
const TD = "border-t border-(--trait) px-[18px] py-[9px] align-baseline";

export function JoueursPanel({ parties, salons, pseudos }: Joueurs) {
  return (
    <div data-joueurs="" className="flex flex-col gap-3.5">
      <EnTete titre="Joueurs et parties">Qui joue, sous quel pseudo, et les dernières parties. Un pseudo s’ouvre sur sa fiche. Les bots sont à la table ; ils ne comptent nulle part ailleurs.</EnTete>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-3.5 max-[1100px]:grid-cols-1">
        <Bloc titre="Salons ouverts" nb={salons.length}>
          <p className="border-b border-(--trait) px-[18px] py-2.5 text-[12.5px] text-(--pale)">
            Ceux qui attendent leur lancement depuis moins d’une heure — « Rejoindre » ne propose pas les autres.
          </p>
          {salons.length === 0 ? (
            <p className="px-[18px] py-4 text-(--doux)">Aucun salon ouvert.</p>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={TH}>Mode</th>
                  <th className={TH}>Code</th>
                  <th className={TH}>À la table</th>
                  <th className={`${TH} text-right`}>Ouvert</th>
                </tr>
              </thead>
              <tbody>
                {salons.map((s) => (
                  <tr key={`${s.mode}-${s.code}`}>
                    <td className={`${TD} whitespace-nowrap`}>{s.mode}</td>
                    <td className={`${TD} font-mono text-[12.5px]`}>{s.code}</td>
                    <td className={TD}>
                      <LiensJoueurs joueurs={s.joueurs} />
                    </td>
                    <td className={`${TD} text-right whitespace-nowrap text-(--doux)`}>
                      <DateLocale ms={s.creeLe.getTime()} options={quand} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Bloc>

        <Bloc titre="Pseudos sans compte" nb="30 jours">
          <p className="border-b border-(--trait) px-[18px] py-2.5 text-[12.5px] text-(--pale)">
            Les {pseudos.length} plus récents, parties et séances confondues, salons compris. En or, ceux qu’un filtre plus large signale : à
            relire, souvent à tort.
          </p>
          {pseudos.length === 0 ? (
            <p className="px-[18px] py-4 text-(--doux)">Aucun pseudo sans compte sur 30 jours.</p>
          ) : (
            <ul>
              {pseudos.map((p) => (
                <li key={p.pseudo} className="flex items-center gap-2.5 border-t border-(--trait) px-[18px] py-2 first:border-t-0">
                  <LienJoueur pseudo={p.pseudo} className={`min-w-0 flex-1 truncate ${estDouteux(p.pseudo) ? "font-semibold text-(--or)" : ""}`} />
                  <span className="text-xs whitespace-nowrap text-(--pale)">
                    vu le <DateLocale ms={p.premiereFois.getTime()} options={quand} />
                    {p.identites > 1 && ` · ${p.identites} connexions`}
                  </span>
                  <EffacerUnPseudo pseudo={p.pseudo} />
                </li>
              ))}
            </ul>
          )}
        </Bloc>
      </div>

      <Bloc titre="Dernières parties" nb={parties.length}>
        <p className="border-b border-(--trait) px-[18px] py-2.5 text-[12.5px] text-(--pale)">
          Multijoueur, Battle Royale et Entraînement. Les séances ouvertes depuis le debug n’y sont pas.
        </p>
        {parties.length === 0 ? (
          <p className="px-[18px] py-4 text-(--doux)">Aucune partie.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={TH}>Quand</th>
                  <th className={TH}>Mode</th>
                  <th className={TH}>État</th>
                  <th className={TH}>Abandons</th>
                  <th className={TH}>À la table</th>
                </tr>
              </thead>
              <tbody>
                {parties.map((p) => (
                  <tr key={p.id}>
                    <td className={`${TD} whitespace-nowrap text-(--doux)`}>
                      <DateLocale ms={p.creeLe.getTime()} options={quand} />
                    </td>
                    <td className={`${TD} whitespace-nowrap`}>{p.mode}</td>
                    <td className={`${TD} whitespace-nowrap text-(--doux)`}>{STATUTS[p.statut] ?? p.statut}</td>
                    <td className={`${TD} tabular-nums`}>{p.abandons || ""}</td>
                    <td className={TD}>
                      <LiensJoueurs joueurs={p.joueurs} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Bloc>
    </div>
  );
}
