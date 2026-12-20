import Link from "./lien";
import { estDouteux } from "@/lib/auth/grossierete";
import type { Activite } from "@/lib/debug/activite";
import type { Tunnel } from "@/lib/debug/arrivees";
import type { Direct, SalonEnDirect } from "@/lib/debug/direct";
import { lienDOnglet } from "@/lib/debug/onglets";
import { libelleDePeriode, type Periode } from "@/lib/debug/periode";
import type { Reponses } from "@/lib/debug/reponses";
import { dateDeLivraison, ecart, type ElementDeLaFile, prochainPassage, quand, resume, verdict } from "@/lib/debug/tableau";
import { playerName } from "@/lib/duel/display";
import { EMOJI_BOT } from "@/lib/emoji/firefox";
import { type ErreurJournalisee, PREFIXE_SERVEUR } from "@/lib/erreurs/journal";
import { horaireDuCron, type Surveillance } from "@/lib/surveillance/donnees";
import { CONSOMMATION_CHEZ_VERCEL, LIMITES_GRATUITES } from "@/lib/surveillance/estimation";
import { Actualiser } from "./actualiser";
import { BoutonTesterLAlerte } from "./bouton-tester-l-alerte";
import { Bloc, BOUTON_PLEIN, EnTete } from "./coque";
import { EffacerUnPseudo } from "./effacer-un-pseudo";
import { FileATraiter } from "./file-a-traiter";
import { LienJoueur } from "./lien-joueur";
import { CaRevient, ChoixDePeriode, PartiesSePassent, periodeDAvant, QuestionsDeLaPeriode, TunnelDArrivee } from "./panneaux-de-la-periode";

/**
 * Debug › Tableau de bord : est-ce que tout répond, qu'est-ce qui attend, qui
 * joue, ce que ça coûte — d'après la maquette validée par Pierre le
 * 14 décembre 2026. Tout vient de nos propres tables
 * (lib/surveillance/donnees.ts, lib/debug/direct.ts) ; les phrases, de
 * lib/debug/tableau.ts. Un écran du debug : il reste en français.
 */

const fr = new Intl.NumberFormat("fr-FR");
const compact = new Intl.NumberFormat("fr-FR", { notation: "compact" });
const pluriel = (n: number, un: string, plusieurs = `${un}s`) => `${fr.format(n)} ${n >= 2 ? plusieurs : un}`;
const pourcent = (n: number, sur: number) => {
  const p = (n / sur) * 100;
  if (p > 0 && p < 0.1) return "< 0,1 %";
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: p > 0 && p < 10 ? 1 : 0 }).format(p)} %`;
};

const COULEURS = ["var(--or)", "var(--violet)", "var(--cyan)", "var(--rose)", "var(--vert)"];

export interface DonneesDuTableau {
  surveillance: Surveillance;
  direct: Direct;
  /** La version servie en préproduction, ou null si elle n'a pas répondu. */
  preprod: string | null;
  file: ElementDeLaFile[];
  aTraiter: { signalements: number; retours: number };
  pannes: { n: number; derniere: ErreurJournalisee | null };
  /** La période choisie, et ce qu'elle a vu (lib/debug/periode.ts, activite.ts, reponses.ts). */
  periode: Periode;
  activite: Activite;
  reponses: Reponses;
  /** Le tunnel d'arrivée de la période (lib/debug/arrivees.ts). */
  tunnel: Tunnel;
  purge: { cron: string; branchee: boolean };
  /** L'adresse de santé, pour le service de surveillance externe. */
  url: string;
  livraison: { version: string; date: string; heure?: string; pousseur: string; commit: string | null };
  maintenant: Date;
}

function Point({ ok }: { ok: boolean }) {
  return <span aria-hidden="true" className={`size-[7px] flex-none rounded-full ${ok ? "bg-(--vert)" : "bg-(--rouge)"}`} />;
}

function Version({ titre, children, title }: { titre: string; children: React.ReactNode; title?: string }) {
  return (
    <div className="min-w-0 flex-1 border-r border-(--trait) px-[18px] py-3 last:border-r-0 max-[820px]:border-r-0 max-[820px]:border-b max-[820px]:last:border-b-0" title={title}>
      <dt className="text-xs text-(--pale)">{titre}</dt>
      <dd className="mt-0.5 flex items-center gap-2 overflow-hidden font-semibold text-ellipsis whitespace-nowrap">{children}</dd>
    </div>
  );
}

const Petit = ({ children, ton = "text-(--doux)" }: { children: React.ReactNode; ton?: string }) => (
  <small className={`text-[12.5px] font-normal ${ton}`}>{children}</small>
);

/** Une petite courbe de sept points, sans axes : la forme, pas les valeurs. */
function Courbe({ valeurs, ton }: { valeurs: number[]; ton: string }) {
  const v = valeurs.length > 1 ? valeurs : [valeurs[0] ?? 0, valeurs[0] ?? 0];
  const max = Math.max(1, ...v);
  const points = v.map((n, i) => `${Math.round((i * 96) / (v.length - 1))},${(34 - (n / max) * 30).toFixed(1)}`).join(" ");
  return (
    <svg viewBox="0 0 96 36" aria-hidden="true" className="col-start-2 row-span-2 row-start-2 h-9 w-24">
      <polyline fill="none" stroke={ton} strokeWidth={2} strokeLinejoin="round" points={points} />
    </svg>
  );
}

function Chiffre({
  titre,
  valeur,
  note,
  ton = "text-(--vert)",
  courbe,
}: {
  titre: string;
  valeur: string;
  note: string;
  ton?: string;
  courbe: { valeurs: number[]; ton: string };
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-end gap-x-3 gap-y-1 rounded-[14px] border border-(--trait) bg-(--plan) px-[18px] pt-4 pb-3">
      <h2 className="col-span-full m-0 text-[13px] font-medium text-(--doux)">{titre}</h2>
      <strong className="text-[30px] leading-[1.1] font-semibold tracking-[-.02em]">{valeur}</strong>
      <Courbe {...courbe} />
      <span className={`col-start-1 text-[12.5px] ${ton}`}>{note}</span>
    </div>
  );
}

function PartiesDansLaPeriode({ activite, periode }: { activite: Activite; periode: Periode }) {
  const series = [
    { cle: "multi", nom: "Multijoueur", ton: "var(--cyan)" },
    { cle: "royale", nom: "Battle Royale", ton: "var(--or)" },
    { cle: "seances", nom: "Entraînement", ton: "var(--vert)" },
  ] as const;
  const barres = activite.seaux;
  const totaux = barres.map((f) => f.multi + f.royale + f.seances);
  const max = Math.max(1, ...totaux);
  const pas = 600 / Math.max(1, barres.length);
  // Cinq repères au plus, le dernier compris, pour que les dates ne se chevauchent pas.
  const tous = Math.max(1, Math.ceil(barres.length / 5));
  const reperes = barres.map((_, i) => i).filter((i) => i % tous === 0 && barres.length - 1 - i >= tous / 2).concat(barres.length - 1);
  const parHeure = periode.pas === "heure";
  return (
    <Bloc
      titre={parHeure ? "Parties par heure" : "Parties par jour"}
      nb={libelleDePeriode(periode)}
      entete={
        <div className="ml-auto flex flex-wrap gap-4 text-[12.5px] text-(--doux)">
          {series.map((s) => (
            <span key={s.cle} className="inline-flex items-center gap-1.5">
              <i aria-hidden="true" className="inline-block size-2 rounded-[2px]" style={{ background: s.ton }} />
              {s.nom}
            </span>
          ))}
        </div>
      }
    >
      <div className="px-[18px] pt-4 pb-3.5">
        <svg
          viewBox="0 0 600 190"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Parties et séances ${parHeure ? "par heure" : "par jour"}, ${libelleDePeriode(periode)} : ${fr.format(totaux.reduce((a, b) => a + b, 0))} en tout.`}
          className="block h-[190px] w-full"
        >
          <g stroke="var(--trait)" strokeWidth={1}>
            {[47, 95, 142].map((y) => (
              <line key={y} x1={0} x2={600} y1={y} y2={y} vectorEffect="non-scaling-stroke" />
            ))}
          </g>
          {barres.map((f, i) => {
            let y = 190;
            return (
              <g key={i}>
                <title>{`${f.libelle} : ${f.multi} Multijoueur, ${f.royale} Battle Royale, ${f.seances} Entraînement — ${pluriel(f.pseudos, "pseudo")}`}</title>
                {/* Une cible pleine hauteur, pour que l'infobulle d'une barre vide se trouve. */}
                <rect x={i * pas} y={0} width={pas} height={190} fill="transparent" />
                {series.map((s) => {
                  const h = (f[s.cle] / max) * 180;
                  y -= h;
                  return h > 0 ? <rect key={s.cle} x={i * pas + Math.min(3, pas * 0.15)} y={y} width={pas - 2 * Math.min(3, pas * 0.15)} height={h} fill={s.ton} /> : null;
                })}
              </g>
            );
          })}
        </svg>
        <div className="relative mt-1.5 h-4 text-[11.5px] text-(--pale)">
          {reperes.map((i) => (
            <span
              key={i}
              className="absolute whitespace-nowrap"
              style={i === barres.length - 1 ? { right: 0 } : { left: `${((i + 0.5) / barres.length) * 100}%`, transform: "translateX(-50%)" }}
            >
              {barres[i]?.libelle}
            </span>
          ))}
        </div>
      </div>
    </Bloc>
  );
}

function Avatars({ joueurs }: { joueurs: string[] }) {
  const vus = joueurs.slice(0, joueurs.length > 4 ? 3 : 4);
  const reste = joueurs.length - vus.length;
  return (
    <div className="flex" aria-label={joueurs.map(playerName).join(", ")} role="img">
      {vus.map((u, i) => (
        <i
          key={u}
          title={playerName(u)}
          className="-ml-1.5 grid size-[22px] place-items-center rounded-full border-2 border-(--plan) text-[10px] font-bold text-[#160b28] not-italic first:ml-0"
          style={{ background: u.startsWith("bot:") ? "var(--plan-2)" : COULEURS[i % COULEURS.length] }}
        >
          {u.startsWith("bot:") ? <span className="text-[13px] leading-none">{EMOJI_BOT}</span> : playerName(u).charAt(0).toUpperCase()}
        </i>
      ))}
      {reste > 0 && (
        <i className="-ml-1.5 grid size-[22px] place-items-center rounded-full border-2 border-(--plan) bg-(--rose) text-[10px] font-bold text-[#160b28] not-italic">
          +{reste}
        </i>
      )}
    </div>
  );
}

function depuis(s: SalonEnDirect, maintenant: Date): string {
  if (s.statut === "waiting") return "en attente";
  if (s.statut !== "playing") return "finie";
  return `${Math.max(1, Math.round((maintenant.getTime() - s.creeLe.getTime()) / 60_000))} min`;
}

function EnCeMoment({ direct, maintenant }: { direct: Direct; maintenant: Date }) {
  return (
    <Bloc
      titre="En ce moment"
      nb={
        <span className="admin-pouls inline-flex items-center gap-1.5 text-[12.5px] text-(--vert)">
          {pluriel(direct.enCours.length, "salon")}
        </span>
      }
      lien={{ href: lienDOnglet("joueurs"), label: "Tout voir" }}
    >
      {direct.enCours.length === 0 ? (
        <p className="px-[18px] py-4 text-(--doux)">Aucun salon actif ces cinq dernières minutes.</p>
      ) : (
        <table className="w-full border-collapse">
          <thead>
            <tr className="text-left text-[12.5px] text-(--pale)">
              <th className="px-[18px] pt-2.5 pb-1.5 font-medium">Salon</th>
              <th className="px-[18px] pt-2.5 pb-1.5 font-medium">À la table</th>
              <th className="px-[18px] pt-2.5 pb-1.5 text-right font-medium">Depuis</th>
            </tr>
          </thead>
          <tbody>
            {direct.enCours.map((s) => (
              <tr key={s.id} className="border-t border-(--trait)">
                <td className="px-[18px] py-[9px]">
                  <span className="inline-flex items-center gap-[7px]">
                    <i aria-hidden="true" className={`size-[7px] rounded-full ${s.mode === "Battle Royale" ? "bg-(--or)" : "bg-(--cyan)"}`} />
                    {s.mode}
                  </span>
                </td>
                <td className="px-[18px] py-[9px]">
                  <Avatars joueurs={s.joueurs} />
                </td>
                <td className="px-[18px] py-[9px] text-right text-(--doux)">{depuis(s, maintenant)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Bloc>
  );
}

function NouveauxPseudos({ activite, periode }: { activite: Activite; periode: Periode }) {
  const pseudos = activite.nouveaux.slice(0, 6);
  return (
    <Bloc titre="Nouveaux pseudos" nb={activite.nouveaux.length > 0 ? `${fr.format(activite.nouveaux.length)}, ${libelleDePeriode(periode)}` : libelleDePeriode(periode)} lien={{ href: lienDOnglet("joueurs"), label: "Tous" }}>
      {pseudos.length === 0 ? (
        <p className="px-[18px] py-4 text-(--doux)">Aucun nouveau pseudo d’invité sur la période.</p>
      ) : (
        <ul>
          {pseudos.map((p) => {
            const douteux = estDouteux(p.pseudo);
            return (
              <li key={p.pseudo} className="flex items-center justify-between gap-2.5 border-t border-(--trait) px-[18px] py-[9px] first:border-t-0">
                <span className="min-w-0 truncate">
                  <LienJoueur pseudo={p.pseudo} className={douteux ? "font-semibold text-(--or)" : ""} />{" "}
                  <span className="text-xs text-(--pale)">{douteux ? "passé le filtre, à vérifier" : `${quand(p.premiereFois, maintenantDe(periode))} · ${pluriel(p.parties, "partie")}`}</span>
                </span>
                <EffacerUnPseudo pseudo={p.pseudo} />
              </li>
            );
          })}
        </ul>
      )}
    </Bloc>
  );
}

/** La fin de la période : « maintenant », sauf pour deux dates passées. */
const maintenantDe = (p: Periode) => new Date(p.fin);

function LigneSysteme({ titre, valeur, children }: { titre: string; valeur?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-t border-(--trait) px-[18px] py-2.5 first:border-t-0">
      <span>{titre}</span>
      <span className="text-right font-medium">{valeur}</span>
      {children}
    </div>
  );
}

const Detail = ({ children }: { children: React.ReactNode }) => <div className="col-span-full text-[12.5px] text-(--pale)">{children}</div>;

function Systeme({ d }: { d: DonneesDuTableau }) {
  const { alertesBranchees } = d.surveillance;
  const derniere = d.pannes.derniere;
  return (
    <Bloc titre="Système" lien={{ href: lienDOnglet("erreurs"), label: "Erreurs" }}>
      <div className="py-1.5">
        <LigneSysteme titre="Pannes du serveur, 24 h" valeur={<span className={d.pannes.n > 0 ? "text-(--rouge)" : "text-(--vert)"}>{d.pannes.n}</span>}>
          {derniere && (
            <Detail>
              {quand(derniere.createdAt, d.maintenant)} — {derniere.ou.replace(PREFIXE_SERVEUR, "")}, « {derniere.message.length > 90 ? `${derniere.message.slice(0, 89)}…` : derniere.message} »
              {derniere.digest && ` — réf. ${derniere.digest}`}
            </Detail>
          )}
        </LigneSysteme>
        <LigneSysteme
          titre="Alertes Discord"
          valeur={<span className={alertesBranchees ? "text-(--vert)" : "text-(--or)"}>{alertesBranchees ? "branchées" : "à brancher"}</span>}
        >
          <Detail>
            {alertesBranchees ? (
              <BoutonTesterLAlerte />
            ) : (
              <>
                Le webhook se pose chez Vercel, dans <code>ALERTE_DISCORD_WEBHOOK</code>.
              </>
            )}
          </Detail>
        </LigneSysteme>
        <LigneSysteme titre="Sonde externe">
          <Detail>
            Un service de surveillance interroge cette adresse toutes les cinq minutes : <code className="break-all text-(--doux)">{d.url}</code>
          </Detail>
        </LigneSysteme>
      </div>
    </Bloc>
  );
}

/** Les limites de l'offre gratuite : nos appels, estimés, et le reste, que Vercel seul mesure. */
function OffreGratuite({ consommation }: { consommation: DonneesDuTableau["surveillance"]["consommation"] }) {
  const largeur = (n: number) => `${Math.min(100, (n / consommation.quota) * 100)}%`;
  return (
    <Bloc titre="Offre gratuite de Vercel" lien={{ href: CONSOMMATION_CHEZ_VERCEL, label: "Consommation" }}>
      <div className="py-1.5">
        <LigneSysteme titre="Appels de fonction ce mois" valeur={`${fr.format(consommation.duMois)} / ${compact.format(consommation.quota)}`}>
          <div
            role="meter"
            aria-label="Appels de fonction estimés ce mois-ci, sur le quota de l'offre gratuite"
            aria-valuemin={0}
            aria-valuemax={consommation.quota}
            aria-valuenow={consommation.duMois}
            className="relative col-span-full h-1.5 rounded-full bg-(--plan-2)"
          >
            <span className="absolute inset-y-0 left-0 rounded-full bg-(--cyan)" style={{ width: largeur(consommation.duMois) }} />
            <em className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-(--doux) opacity-60" style={{ left: largeur(consommation.projection) }} />
          </div>
          <Detail>
            Le trait marque la fin de mois prévue : {fr.format(consommation.projection)}. Une estimation d’après les parties seules : ni les visites
            des pages publiques, ni ce panneau n’y sont.
          </Detail>
        </LigneSysteme>
        {LIMITES_GRATUITES.map((l) => (
          <LigneSysteme key={l.quoi} titre={l.quoi} valeur={l.limite}>
            {l.note && <Detail>{l.note}</Detail>}
          </LigneSysteme>
        ))}
        <LigneSysteme titre="Une limite dépassée">
          <Detail>
            Vercel peut mettre le site en pause, et il ne repart pas tout seul. Hors appels, ce sont les plafonds et non la consommation : sur cette
            offre, elle ne se lit que chez Vercel.
          </Detail>
        </LigneSysteme>
      </div>
    </Bloc>
  );
}

export function TableauDeBord(d: DonneesDuTableau) {
  const { surveillance: s, direct, aTraiter, maintenant, periode, activite } = d;
  const { sante, consommation } = s;
  const enAttente = aTraiter.signalements + aTraiter.retours;
  const ecartJoueurs = ecart(activite.pseudos.n, activite.pseudos.avant);
  const ecartParties = ecart(activite.parties.n, activite.parties.avant);
  const avant = periodeDAvant(periode);
  const note = (e: ReturnType<typeof ecart>, rien: string) => (!e ? rien : e.texte === "nouveau" ? `nouveau : ${rien}` : `${e.texte} sur ${avant}`);
  const projection = consommation.projection / consommation.quota;
  const prochaine = prochainPassage(d.purge.cron, maintenant);
  const salons = [direct.salons > 0 && `dans ${pluriel(direct.salons, "salon")}`, direct.seances > 0 && `${fr.format(direct.seances)} en Entraînement`]
    .filter(Boolean)
    .join(", ");

  return (
    <div data-tableau-de-bord="">
      <EnTete
        titre={
          <>
            <span
              aria-hidden="true"
              className={`mr-2.5 inline-block size-[9px] rounded-full align-[3px] ${sante.ok ? "bg-(--vert) shadow-[0_0_0_4px_rgba(46,204,126,.16)]" : "bg-(--rouge) shadow-[0_0_0_4px_rgba(255,90,99,.16)]"}`}
            />
            {verdict({ jeu: sante.jeu.ok, questions: sante.questions.ok }, enAttente)}
          </>
        }
        actions={
          <>
            <Actualiser />
            <Link href={lienDOnglet("boite")} className={BOUTON_PLEIN}>
              Traiter la file
            </Link>
          </>
        }
      >
        {resume({ ...aTraiter, pannes: d.pannes.n })}
      </EnTete>

      <dl className="mb-[22px] flex overflow-hidden rounded-[14px] border border-(--trait) bg-(--plan) max-[820px]:flex-col">
        <Version
          titre="En production"
          title={`Livrée par ${d.livraison.pousseur} · région ${sante.region}${d.livraison.commit ? ` · commit ${d.livraison.commit}` : ""}`}
        >
          {d.livraison.version} <Petit>{dateDeLivraison(d.livraison.date, d.livraison.heure, maintenant)}</Petit>
        </Version>
        <Version titre="En préprod">
          {d.preprod ?? "—"}{" "}
          {d.preprod === null ? (
            <Petit ton="text-(--or)">injoignable</Petit>
          ) : d.preprod === d.livraison.version ? (
            <Petit ton="text-(--vert)">identique</Petit>
          ) : (
            <Petit ton="text-(--or)">différente</Petit>
          )}
        </Version>
        <Version titre="Bases de données">
          <Point ok={sante.jeu.ok} />
          Jeu {sante.jeu.ok ? `${fr.format(sante.jeu.ms)} ms` : "muette"} <Point ok={sante.questions.ok} />
          Questions {sante.questions.ok ? `${fr.format(sante.questions.ms)} ms` : "muette"}
        </Version>
        <Version
          titre="Prochaine purge"
          title={
            d.purge.branchee
              ? "Le cron de Vercel appelle /api/conservation (lib/db/conservation.ts). Ses passages se lisent dans l'onglet Cron Jobs de Vercel."
              : "Sans la variable CRON_SECRET, la route refuse tout et rien ne se purge."
          }
        >
          {prochaine ?? horaireDuCron(d.purge.cron)} {d.purge.branchee ? <Petit>heure de Paris</Petit> : <Petit ton="text-(--or)">non branchée</Petit>}
        </Version>
      </dl>

      <ChoixDePeriode periode={periode} maintenant={maintenant} />

      <section aria-label={`Les chiffres de la période : ${libelleDePeriode(periode)}`} className="mb-[22px] grid grid-cols-4 gap-3.5 max-[1100px]:grid-cols-2 max-[560px]:grid-cols-1">
        <Chiffre
          titre="Pseudos qui ont joué"
          valeur={fr.format(activite.pseudos.n)}
          note={note(ecartJoueurs, `personne sur ${avant}`)}
          ton={ecartJoueurs?.baisse ? "text-(--rouge)" : ecartJoueurs ? "text-(--vert)" : "text-(--doux)"}
          courbe={{ valeurs: activite.seaux.map((f) => f.pseudos), ton: "var(--violet)" }}
        />
        <Chiffre
          titre="Parties jouées"
          valeur={fr.format(activite.parties.n)}
          note={note(ecartParties, `aucune sur ${avant}`)}
          ton={ecartParties?.baisse ? "text-(--rouge)" : ecartParties ? "text-(--vert)" : "text-(--doux)"}
          courbe={{ valeurs: activite.seaux.map((f) => f.multi + f.royale + f.seances), ton: "var(--cyan)" }}
        />
        <Chiffre
          titre="En jeu en ce moment"
          valeur={fr.format(direct.joueurs)}
          note={salons || "personne ces cinq dernières minutes"}
          ton={direct.joueurs > 0 ? "text-(--vert)" : "text-(--doux)"}
          courbe={{ valeurs: direct.semaine, ton: "var(--vert)" }}
        />
        <Chiffre
          titre="Appels Vercel du mois, estimés"
          valeur={pourcent(consommation.duMois, consommation.quota)}
          note={`fin de mois prévue à ${pourcent(consommation.projection, consommation.quota)}`}
          ton={projection >= 1 ? "text-(--rouge)" : projection >= 0.5 ? "text-(--or)" : "text-(--vert)"}
          courbe={{ valeurs: consommation.cumul, ton: "var(--or)" }}
        />
      </section>

      <div className="grid grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] items-start gap-3.5 max-[1100px]:grid-cols-1">
        <div className="flex min-w-0 flex-col gap-3.5">
          <FileATraiter
            titre="À traiter"
            elements={d.file}
            lien={{ href: lienDOnglet("boite"), label: "Ouvrir la file" }}
            vide="Rien à traiter : aucun signalement ni retour en attente."
          />
          <PartiesDansLaPeriode activite={activite} periode={periode} />
        </div>
        <div className="flex min-w-0 flex-col gap-3.5">
          <EnCeMoment direct={direct} maintenant={maintenant} />
          <NouveauxPseudos activite={activite} periode={periode} />
          <Systeme d={d} />
          <OffreGratuite consommation={consommation} />
        </div>
      </div>

      <div className="mt-3.5 flex flex-col gap-3.5">
        <TunnelDArrivee tunnel={d.tunnel} periode={periode} />
        <CaRevient a={activite} periode={periode} />
        <PartiesSePassent a={activite} periode={periode} />
        <QuestionsDeLaPeriode r={d.reponses} periode={periode} />
      </div>
    </div>
  );
}
