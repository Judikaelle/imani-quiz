import Link from "next/link";
import { DateLocale } from "@/components/ui/date-locale";
import { estDouteux } from "@/lib/auth/grossierete";
import type { FicheDuJoueur as Fiche } from "@/lib/debug/joueur";
import { lienDOnglet, lienDuContenu } from "@/lib/debug/onglets";
import { quand as depuis } from "@/lib/debug/tableau";
import { Bloc, BOUTON, EnTete, PETIT_BOUTON } from "./coque";
import { EffacerUnPseudo } from "./effacer-un-pseudo";

/**
 * Debug › Joueurs › la fiche d'un pseudo (lib/debug/joueur.ts) : ses
 * identités, ses parties, ses signalements et ses retours. On y arrive en
 * cliquant un pseudo n'importe où dans le debug. Lecture seule, sauf
 * l'effacement d'un pseudo d'invité.
 */

const quand = { dateStyle: "short", timeStyle: "short" } as const;
const TH = "px-[18px] pt-2.5 pb-1.5 text-left text-[12.5px] font-medium text-(--pale)";
const TD = "border-t border-(--trait) px-[18px] py-[9px] align-baseline";
const fr = new Intl.NumberFormat("fr-FR");
const pluriel = (n: number, mot: string, plusieurs = `${mot}s`) => `${fr.format(n)} ${n >= 2 ? plusieurs : mot}`;
const ETATS = { finie: "finie", "non finie": "laissée en plan", "en cours": "en cours" } as const;
const MODES: Record<string, string> = { duel: "Duel", multi: "Multijoueur", royale: "Battle Royale", solo: "Entraînement" };

export function FicheDuJoueur({ fiche, maintenant }: { fiche: Fiche | null; maintenant: Date }) {
  const retour = (
    <Link href={lienDOnglet("joueurs")} className={BOUTON}>
      Joueurs et parties
    </Link>
  );
  if (!fiche) {
    return (
      <EnTete titre="Pseudo introuvable" actions={retour}>
        L’adresse ne nomme pas de pseudo lisible.
      </EnTete>
    );
  }
  const { identites, parties, signalements, retours } = fiche;
  const premiere = identites.reduce<Date | null>((m, i) => (!m || i.premiere < m ? i.premiere : m), null);
  const derniere = identites.reduce<Date | null>((m, i) => (!m || i.derniere > m ? i.derniere : m), null);
  const total = identites.reduce((s, i) => s + i.parties, 0);

  return (
    <div data-fiche-joueur="" className="flex flex-col gap-3.5">
      <EnTete
        titre={<span className={estDouteux(fiche.pseudo) ? "text-(--or)" : ""}>{fiche.pseudo}</span>}
        actions={
          <>
            {retour}
            {fiche.invite && (
              <span className="inline-flex items-center gap-1 pl-1 text-[13px] text-(--doux)">
                Effacer <EffacerUnPseudo pseudo={fiche.pseudo} />
              </span>
            )}
          </>
        }
      >
        {identites.length === 0
          ? "Aucune partie sous ce pseudo, ni en invité ni en compte nommé."
          : `${pluriel(identites.length, "identité")}, ${pluriel(total, "partie")} — vu pour la première fois ${depuis(premiere!, maintenant)}, la dernière ${depuis(derniere!, maintenant)}.`}
        {estDouteux(fiche.pseudo) && " Un filtre plus large signale ce pseudo : à relire, souvent à tort."}
      </EnTete>

      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start gap-3.5 max-[1100px]:grid-cols-1">
        <Bloc titre="Identités" nb={identites.length}>
          <p className="border-b border-(--trait) px-[18px] py-2.5 text-[12.5px] text-(--pale)">
            Une identité d’invité naît à chaque connexion : la même personne revient souvent sous une autre. Deux personnes au même pseudo
            partagent aussi cette fiche.
          </p>
          {identites.length === 0 ? (
            <p className="px-[18px] py-4 text-(--doux)">Aucune.</p>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className={TH}>Identité</th>
                  <th className={TH}>Première partie</th>
                  <th className={TH}>Dernière</th>
                  <th className={`${TH} text-right`}>Parties</th>
                </tr>
              </thead>
              <tbody>
                {identites.map((i) => (
                  <tr key={i.username}>
                    <td className={`${TD} font-mono text-[12.5px] break-all`}>{i.username}</td>
                    <td className={`${TD} whitespace-nowrap text-(--doux)`}>
                      <DateLocale ms={i.premiere.getTime()} options={quand} />
                    </td>
                    <td className={`${TD} whitespace-nowrap text-(--doux)`}>
                      <DateLocale ms={i.derniere.getTime()} options={quand} />
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>{i.parties}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Bloc>

        <div className="flex min-w-0 flex-col gap-3.5">
          <Bloc titre="Signalements" nb={signalements.length}>
            {signalements.length === 0 ? (
              <p className="px-[18px] py-4 text-(--doux)">Aucune question signalée.</p>
            ) : (
              <ul>
                {signalements.map((s) => (
                  <li key={s.id} className="flex items-start gap-3 border-t border-(--trait) px-[18px] py-2.5 first:border-t-0">
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2">{s.enonce ? `« ${s.enonce} »` : <span className="font-mono text-[12.5px]">{s.questionId}</span>}</p>
                      <p className={`mt-0.5 ${s.raison ? "text-(--doux)" : "text-(--pale) italic"}`}>{s.raison ?? "Sans raison donnée."}</p>
                      <p className="mt-0.5 text-[12.5px] text-(--pale)">
                        {depuis(s.t, maintenant)}, en {MODES[s.mode] ?? s.mode}
                        {s.traite && " · traité"}
                      </p>
                    </div>
                    <Link href={lienDuContenu("corpus", { q: s.questionId })} className={PETIT_BOUTON}>
                      Retoucher
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Bloc>
          <Bloc titre="Retours" nb={retours.length}>
            {retours.length === 0 ? (
              <p className="px-[18px] py-4 text-(--doux)">Aucun retour écrit.</p>
            ) : (
              <ul>
                {retours.map((r) => (
                  <li key={r.id} className="border-t border-(--trait) px-[18px] py-2.5 first:border-t-0">
                    <p className="whitespace-pre-wrap text-(--doux)">{r.message}</p>
                    <p className="mt-0.5 text-[12.5px] text-(--pale)">
                      {depuis(r.t, maintenant)}
                      {r.page && ` · depuis ${r.page}`}
                      {r.traite && " · traité"}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Bloc>
        </div>
      </div>

      <Bloc titre="Parties" nb={parties.length >= 100 ? "les 100 dernières" : parties.length}>
        <p className="border-b border-(--trait) px-[18px] py-2.5 text-[12.5px] text-(--pale)">
          Le classement d’une partie n’est pas gardé en base — il se recalcule à la relecture : on lit ici les bonnes réponses. Les séances
          ouvertes depuis le debug n’y sont pas.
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
                  <th className={`${TH} text-right`}>Justes / répondues</th>
                  <th className={TH}>À la table</th>
                  <th className={TH}>Fin de partie</th>
                </tr>
              </thead>
              <tbody>
                {parties.map((p) => (
                  <tr key={`${p.id}-${p.identite}`}>
                    <td className={`${TD} whitespace-nowrap text-(--doux)`}>
                      <DateLocale ms={p.t.getTime()} options={quand} />
                    </td>
                    <td className={`${TD} whitespace-nowrap`}>{p.mode}</td>
                    <td className={`${TD} whitespace-nowrap ${p.etat === "non finie" ? "text-(--or)" : "text-(--doux)"}`}>{ETATS[p.etat]}</td>
                    <td className={`${TD} text-right tabular-nums`}>
                      {p.justes} / {p.reponses}
                      <span className="text-xs text-(--pale)"> sur {p.questions}</span>
                    </td>
                    <td className={`${TD} whitespace-nowrap text-(--doux)`}>
                      {p.mode === "Entraînement" ? "en solo" : `${pluriel(p.humains, "personne")}${p.bots ? `, ${pluriel(p.bots, "bot")}` : ""}`}
                    </td>
                    <td className={`${TD} whitespace-nowrap text-(--doux)`}>
                      {p.parti ? (
                        <span className="text-(--or)">{p.mode === "Entraînement" ? "séance laissée" : `départ à la question ${Math.min(p.reponses + 1, p.questions)}`}</span>
                      ) : p.elimineeA != null ? (
                        `sans vie à la question ${p.elimineeA}`
                      ) : p.etat === "finie" ? (
                        "jusqu’au bout"
                      ) : (
                        "—"
                      )}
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
