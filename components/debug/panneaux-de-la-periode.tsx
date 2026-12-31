import Link from "./lien";
import { type Activite, JOURS_POUR_ETRE_NOUVEAU } from "@/lib/debug/activite";
import type { Tunnel } from "@/lib/debug/arrivees";
import { lienDuContenu } from "@/lib/debug/onglets";
import { type CleDePeriode, jourAParis, libelleDePeriode, parametresDePeriode, type Periode, PERIODES } from "@/lib/debug/periode";
import { MIN_REPONSES, type Reponses } from "@/lib/debug/reponses";
import { dureeLisible, ecart, taux } from "@/lib/debug/tableau";
import { fr as dico } from "@/lib/i18n/fr";
import { CONFIDENCE_BY_VALUE } from "@/lib/quiz/confidence";
import { Bloc, PETIT_BOUTON } from "./coque";

/**
 * Ce que le tableau de bord de Debug dit de la période choisie, sous ses
 * chiffres : le sélecteur, puis trois questions — est-ce que ça revient,
 * est-ce que les parties se passent bien, quelles questions ne vont pas
 * (lib/debug/activite.ts, lib/debug/reponses.ts). Ce qui n'est pas mesuré
 * se dit à l'endroit où on le chercherait.
 */

const fr = new Intl.NumberFormat("fr-FR");
const un = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const pluriel = (n: number, mot: string, plusieurs = `${mot}s`) => `${fr.format(n)} ${n >= 2 ? plusieurs : mot}`;
const TH = "px-[18px] pt-2.5 pb-1.5 text-left text-[12.5px] font-medium text-(--pale)";
const TD = "border-t border-(--trait) px-[18px] py-[9px] align-baseline";
const NOTE = "px-[18px] py-2.5 text-[12.5px] text-(--pale)";
const TITRE = "text-[13px] font-medium text-(--doux)";

/** « la semaine d'avant », « les 24 h d'avant » : à quoi l'on compare. */
export function periodeDAvant(p: Periode): string {
  return p.cle === "24h" ? "les 24 h d’avant" : p.cle === "7j" ? "les 7 jours d’avant" : p.cle === "30j" ? "les 30 jours d’avant" : "la période d’avant";
}

/** « +38 % », « nouveau », en couleur ; rien quand il n'y a rien à comparer. */
export function Ecart({ actuel, avant, inverse = false }: { actuel: number; avant: number; inverse?: boolean }) {
  const e = ecart(actuel, avant);
  if (!e) return null;
  const mauvais = e.texte !== "stable" && e.texte !== "nouveau" && e.baisse !== inverse;
  return <span className={`text-[12.5px] ${e.texte === "stable" || e.texte === "nouveau" ? "text-(--doux)" : mauvais ? "text-(--rouge)" : "text-(--vert)"}`}>{e.texte}</span>;
}

export function ChoixDePeriode({ periode, maintenant }: { periode: Periode; maintenant: Date }) {
  const lien = (cle: CleDePeriode) => {
    const q = new URLSearchParams(parametresDePeriode({ cle, du: "", au: "" })).toString();
    return `/debug${q ? `?${q}` : ""}`;
  };
  const auj = jourAParis(maintenant.getTime());
  return (
    <div className="mb-[22px] flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[14px] border border-(--trait) bg-(--plan) px-3 py-2">
      <nav aria-label="Période" className="flex flex-wrap gap-1">
        {PERIODES.map((p) => (
          <Link
            key={p.cle}
            href={lien(p.cle)}
            aria-current={periode.cle === p.cle ? "page" : undefined}
            className="rounded-full px-3 py-1 text-[13px] text-(--doux) hover:text-(--texte) aria-[current=page]:bg-(--plan-2) aria-[current=page]:text-(--texte) aria-[current=page]:shadow-[inset_0_0_0_1px_var(--trait)]"
          >
            {p.label}
          </Link>
        ))}
      </nav>
      <form action="/debug" method="get" className="flex items-center gap-1.5 text-[13px] text-(--doux)">
        <label className="flex items-center gap-1.5">
          Du
          <input type="date" name="du" required max={auj} defaultValue={periode.du} className="rounded-[7px] border border-(--trait) bg-(--plan-2) px-2 py-1 text-(--texte) [color-scheme:dark]" />
        </label>
        <label className="flex items-center gap-1.5">
          au
          <input type="date" name="au" required max={auj} defaultValue={periode.au} className="rounded-[7px] border border-(--trait) bg-(--plan-2) px-2 py-1 text-(--texte) [color-scheme:dark]" />
        </label>
        <button type="submit" className={`${PETIT_BOUTON} ${periode.cle === "dates" ? "border-(--violet)" : ""}`}>
          Voir
        </button>
      </form>
      <p className="ml-auto text-[12.5px] text-(--pale)">
        {libelleDePeriode(periode)}, heure de Paris — comparé à {periodeDAvant(periode)}
        {periode.cle !== "24h" && periode.cle !== "7j" && periode.cle !== "30j" && ", de même durée"}
      </p>
    </div>
  );
}

/** Un chiffre d'un panneau : la valeur, ce qu'elle compte, et une ligne pour la lire. */
function Stat({ valeur, quoi, note }: { valeur: React.ReactNode; quoi: string; note: React.ReactNode }) {
  return (
    <div className="min-w-0 border-r border-(--trait) px-[18px] py-3 last:border-r-0 max-[820px]:border-r-0 max-[820px]:border-b">
      <p className={TITRE}>{quoi}</p>
      <p className="mt-0.5 text-[24px] leading-[1.15] font-semibold tracking-[-.01em]">{valeur}</p>
      <p className="mt-0.5 text-[12.5px] text-(--pale)">{note}</p>
    </div>
  );
}

const JOURS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];

/** Les parties par jour de la semaine et par heure, à Paris : plus c'est plein, plus c'est violet. */
function Carte({ carte }: { carte: number[][] }) {
  const max = Math.max(1, ...carte.flat());
  const total = carte.flat().reduce((a, b) => a + b, 0);
  const W = 22;
  const H = 16;
  const G = 36;
  return (
    <svg viewBox={`0 0 ${G + 24 * W} ${7 * H + 18}`} role="img" aria-label={`${pluriel(total, "partie")} par jour de la semaine et par heure, à Paris.`} className="block h-auto w-full">
      {carte.map((ligne, j) => (
        <g key={j}>
          <text x={0} y={j * H + 12} fontSize={10.5} fill="var(--pale)">
            {JOURS[j]}
          </text>
          {ligne.map((n, h) => (
            <rect key={h} x={G + h * W + 1} y={j * H + 1} width={W - 2} height={H - 2} rx={2} fill={n ? "var(--violet)" : "var(--plan-2)"} fillOpacity={n ? 0.2 + 0.8 * (n / max) : 1}>
              <title>{`${JOURS[j]} ${h} h : ${pluriel(n, "partie")}`}</title>
            </rect>
          ))}
        </g>
      ))}
      {[0, 6, 12, 18, 23].map((h) => (
        <text key={h} x={G + h * W + W / 2} y={7 * H + 13} fontSize={10.5} fill="var(--pale)" textAnchor="middle">
          {h} h
        </text>
      ))}
    </svg>
  );
}

export function CaRevient({ a, periode }: { a: Activite; periode: Periode }) {
  const { retour } = a;
  const cohorte = (c: { revenus: number; sur: number } | null, jours: string) =>
    c ? (
      { valeur: taux(c.revenus, c.sur), note: `${fr.format(c.revenus)} sur ${pluriel(c.sur, "nouveau pseudo", "nouveaux pseudos")}` }
    ) : (
      { valeur: <span className="text-(--pale)">trop tôt</span>, note: `aucun nouveau pseudo n’a encore eu ${jours}` }
    );
  const j1 = cohorte(retour.j1, "son lendemain");
  const j7 = cohorte(retour.j7, "ses 7 jours");
  return (
    <Bloc titre="Est-ce que ça revient ?" nb={libelleDePeriode(periode)} data-ca-revient="">
      <div className="grid grid-cols-4 border-b border-(--trait) max-[820px]:grid-cols-1">
        <Stat
          quoi="De retour un autre jour"
          valeur={fr.format(retour.plusieursJours)}
          note={`sur ${pluriel(a.pseudos.n, "pseudo")} · ${fr.format(retour.unJour)} d’un seul jour`}
        />
        <Stat quoi="De retour le lendemain" valeur={j1.valeur} note={j1.note} />
        <Stat quoi="De retour sous 7 jours" valeur={j7.valeur} note={j7.note} />
        <Stat
          quoi="Parties par pseudo"
          valeur={
            <>
              {un.format(retour.partiesParPseudo.mediane)} <Ecart actuel={retour.partiesParPseudo.mediane} avant={retour.partiesParPseudo.medianeAvant} />
            </>
          }
          note={retour.partiesParPseudo.qui ? `médiane · au plus ${fr.format(retour.partiesParPseudo.max)}, ${retour.partiesParPseudo.qui}` : "personne n’a joué"}
        />
      </div>
      <p className={`${NOTE} border-b border-(--trait)`}>
        Compté par pseudo affiché : une identité d’invité change à chaque connexion, et deux personnes au même pseudo comptent pour une.
        « Nouveau » : pas vu dans les {JOURS_POUR_ETRE_NOUVEAU} jours d’avant la période ({fr.format(retour.nouveaux)} cette fois).
      </p>
      <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] max-[1100px]:grid-cols-1">
        <div className="border-r border-(--trait) max-[1100px]:border-r-0 max-[1100px]:border-b">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={TH}>Durée d’une partie finie</th>
                <th className={`${TH} text-right`}>En moyenne</th>
                <th className={`${TH} text-right`}>Avant</th>
              </tr>
            </thead>
            <tbody>
              {a.durees.map((d) => (
                <tr key={d.mode}>
                  <td className={TD}>
                    {d.mode} <span className="text-xs text-(--pale)">{d.n > 0 && pluriel(d.n, "partie")}</span>
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>{d.moyenne == null ? <span className="text-(--pale)">—</span> : dureeLisible(d.moyenne)}</td>
                  <td className={`${TD} text-right text-(--doux) tabular-nums`}>{d.avant == null ? "—" : dureeLisible(d.avant)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={NOTE}>
            Multijoueur et Battle Royale : de la première à la dernière réponse — l’attente au salon et la première question n’y sont pas.
            Entraînement : de l’ouverture de la séance à sa fin.
          </p>
        </div>
        <div className="px-[18px] pt-3 pb-3.5">
          <p className={`${TITRE} mb-2`}>Quand on joue</p>
          <Carte carte={a.carte} />
        </div>
      </div>
    </Bloc>
  );
}

/** « Q1 ×3 · Q4 ×1 » : où l'on part, les questions les plus quittées d'abord. */
function OuLOnPart({ questions }: { questions: [number, number][] }) {
  if (questions.length === 0) return <span className="text-(--pale)">—</span>;
  const tri = [...questions].sort((x, y) => y[1] - x[1] || x[0] - y[0]).slice(0, 4);
  return (
    <span className="text-(--doux)">
      {tri.map(([q, n]) => `Q${q} ×${n}`).join(" · ")}
      {questions.length > 4 && " …"}
    </span>
  );
}

const LANGUES: Record<string, string> = { fr: "français", en: "anglais", es: "espagnol" };

export function PartiesSePassent({ a, periode }: { a: Activite; periode: Periode }) {
  const tables = a.tables.reduce((s, t) => s + t.n, 0);
  const maxTable = Math.max(1, ...a.tables.map((t) => t.n));
  const totalLangues = a.langues.reduce((s, l) => s + l.n, 0);
  return (
    <Bloc titre="Est-ce que les parties se passent bien ?" nb={libelleDePeriode(periode)} data-parties-se-passent="">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={TH}>Mode</th>
              <th className={`${TH} text-right`}>Lancées</th>
              <th className={`${TH} text-right`}>Laissées en plan</th>
              <th className={`${TH} text-right`}>Départs en route</th>
              <th className={TH}>Où l’on part</th>
            </tr>
          </thead>
          <tbody>
            {a.deroule.map((d) => {
              const finies = d.lancees - d.enCours;
              return (
                <tr key={d.mode}>
                  <td className={`${TD} whitespace-nowrap`}>{d.mode}</td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {fr.format(d.lancees)}
                    {d.enCours > 0 && <span className="block text-xs text-(--pale)">{fr.format(d.enCours)} en cours</span>}
                  </td>
                  <td className={`${TD} text-right whitespace-nowrap tabular-nums`}>
                    {taux(d.nonFinies, finies)} <span className="text-xs text-(--pale)">({fr.format(d.nonFinies)})</span>{" "}
                    <Ecart actuel={finies ? d.nonFinies / finies : 0} avant={d.avant.lancees ? d.avant.nonFinies / d.avant.lancees : 0} inverse />
                  </td>
                  <td className={`${TD} text-right whitespace-nowrap tabular-nums`}>
                    {taux(d.departs, d.sieges)} <span className="text-xs text-(--pale)">({fr.format(d.departs)})</span>{" "}
                    <Ecart actuel={d.sieges ? d.departs / d.sieges : 0} avant={d.avant.sieges ? d.avant.departs / d.avant.sieges : 0} inverse />
                  </td>
                  <td className={TD}>
                    <OuLOnPart questions={d.questions} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className={`${NOTE} border-t border-(--trait)`}>
        « Laissée en plan » : une partie qui ne s’est pas finie — personne n’est resté, ou rien n’a bougé depuis deux heures ; une séance
        d’Entraînement jamais terminée. Une partie de Multijoueur continue pour qui reste quand une personne s’en va : ces départs ont leur
        colonne, sur toutes les places assises. « Où l’on part » : la question qui suivait la dernière réponse donnée.
      </p>
      <div className="grid grid-cols-2 border-t border-(--trait) max-[820px]:grid-cols-1">
        <div className="border-r border-(--trait) px-[18px] py-3 max-[820px]:border-r-0 max-[820px]:border-b">
          <p className={`${TITRE} mb-2`}>Personnes à la table, Multijoueur et Battle Royale</p>
          {tables === 0 ? (
            <p className="text-(--pale)">Aucune partie à plusieurs.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {a.tables.map((t) => (
                <li key={t.taille} className="grid grid-cols-[64px_minmax(0,1fr)_40px] items-center gap-2 text-[12.5px]">
                  <span className="text-(--doux)">{t.taille}</span>
                  <span className="h-2 rounded-full bg-(--plan-2)">
                    <span className="block h-full rounded-full bg-(--cyan)" style={{ width: `${(t.n / maxTable) * 100}%` }} />
                  </span>
                  <span className="text-right tabular-nums">{fr.format(t.n)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-[12.5px] text-(--pale)">
            Bots : {taux(a.bots.bots, a.bots.sieges)} des places ({fr.format(a.bots.bots)} sur {fr.format(a.bots.sieges)}).
          </p>
        </div>
        <div className="px-[18px] py-3">
          <p className={`${TITRE} mb-2`}>Langue des parties</p>
          {totalLangues === 0 ? (
            <p className="text-(--pale)">Aucune partie.</p>
          ) : (
            <>
              <div className="flex h-2 overflow-hidden rounded-full bg-(--plan-2)" aria-hidden="true">
                {a.langues.map((l, i) => (
                  <span key={l.langue} style={{ width: `${(l.n / totalLangues) * 100}%`, background: i === 0 ? "var(--violet)" : i === 1 ? "var(--or)" : "var(--pale)" }} />
                ))}
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-4 text-[12.5px] text-(--doux)">
                {a.langues.map((l) => (
                  <li key={l.langue}>
                    {LANGUES[l.langue] ?? l.langue} {taux(l.n, totalLangues)} <span className="text-(--pale)">({fr.format(l.n)})</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    </Bloc>
  );
}

function LigneDeQuestion({ id, enonce, detail }: { id: string; enonce: string | null; detail: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3 border-t border-(--trait) px-[18px] py-2.5 first:border-t-0">
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2">{enonce ?? <span className="font-mono text-[12.5px] text-(--pale)">{id}</span>}</p>
        <p className="mt-0.5 text-[12.5px] text-(--pale)">{detail}</p>
      </div>
      <Link href={lienDuContenu("corpus", { q: id })} className={PETIT_BOUTON}>
        Retoucher
      </Link>
    </li>
  );
}

function Colonne({ titre, vide, children }: { titre: string; vide: string; children: React.ReactNode[] }) {
  return (
    <div className="min-w-0 border-r border-(--trait) last:border-r-0 max-[1100px]:border-r-0 max-[1100px]:border-b max-[1100px]:last:border-b-0">
      <p className={`${TITRE} px-[18px] pt-3 pb-1`}>{titre}</p>
      {children.length === 0 ? <p className="px-[18px] pb-3 text-(--pale)">{vide}</p> : <ul>{children}</ul>}
    </div>
  );
}

/** Ce que chaque matière a donné : ce qui sort, et ce qui se réussit. */
function Matieres({ matieres }: { matieres: Reponses["matieres"] }) {
  const tirages = matieres.reduce((s, m) => s + m.tirages, 0);
  const max = Math.max(1, ...matieres.map((m) => m.tirages));
  return (
    <div className="overflow-x-auto border-b border-(--trait)" data-matieres-de-la-periode="">
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={TH}>Matière</th>
            <th className={`${TH} text-right`}>Questions posées</th>
            <th className={`${TH} w-[24%] max-[700px]:hidden`}>Leur part</th>
            <th className={`${TH} text-right`}>Réponses</th>
            <th className={`${TH} text-right`}>Réussite</th>
            <th className={`${TH} text-right`}>Au corpus</th>
          </tr>
        </thead>
        <tbody>
          {matieres.map((m) => (
            <tr key={m.slug}>
              <td className={TD}>{m.nom}</td>
              <td className={`${TD} text-right tabular-nums`}>{fr.format(m.tirages)}</td>
              <td className={`${TD} max-[700px]:hidden`}>
                <span className="grid grid-cols-[minmax(0,1fr)_44px] items-center gap-2 text-[12.5px]">
                  <span className="h-2 rounded-full bg-(--plan-2)">
                    <span className="block h-full rounded-full bg-(--violet)" style={{ width: `${(m.tirages / max) * 100}%` }} />
                  </span>
                  <span className="text-right text-(--doux) tabular-nums">{taux(m.tirages, tirages)}</span>
                </span>
              </td>
              <td className={`${TD} text-right tabular-nums`}>{fr.format(m.n)}</td>
              <td className={`${TD} text-right tabular-nums`}>
                {m.n >= MIN_REPONSES ? taux(m.justes, m.n) : <span className="text-(--pale)">—</span>}
              </td>
              <td className={`${TD} text-right text-(--doux) tabular-nums`}>{fr.format(m.corpus)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`${NOTE} border-t border-(--trait)`}>
        Une question posée à une table compte une fois, quel que soit le nombre de personnes. La réussite se dit à partir de {MIN_REPONSES} réponses.
      </p>
    </div>
  );
}

export function QuestionsDeLaPeriode({ r, periode }: { r: Reponses; periode: Periode }) {
  const justes = (q: { n: number; justes: number }) => `${fr.format(q.justes)} juste${q.justes >= 2 ? "s" : ""} sur ${fr.format(q.n)} · ${taux(q.justes, q.n)}`;
  const assez = `Aucune question n’a ${MIN_REPONSES} réponses sur la période.`;
  return (
    <Bloc titre="Questions" nb={libelleDePeriode(periode)} lien={{ href: lienDuContenu("corpus"), label: "Tout le corpus" }} data-questions-de-la-periode="">
      <p className={`${NOTE} border-b border-(--trait)`}>
        {pluriel(r.total, "réponse")} de personnes, bots exclus ; {pluriel(r.qualifiees, "question")} en ont au moins {MIN_REPONSES}, le seuil pour
        figurer dans un classement.
      </p>
      <div className="grid grid-cols-3 border-b border-(--trait) max-[1100px]:grid-cols-1">
        <Colonne titre="Les plus ratées" vide={assez}>
          {r.ratees.map((q) => (
            <LigneDeQuestion key={q.id} id={q.id} enonce={q.enonce} detail={justes(q)} />
          ))}
        </Colonne>
        <Colonne titre="Les mieux réussies" vide={assez}>
          {r.reussies.map((q) => (
            <LigneDeQuestion key={q.id} id={q.id} enonce={q.enonce} detail={justes(q)} />
          ))}
        </Colonne>
        <Colonne titre="Les plus signalées" vide="Aucun signalement sur la période.">
          {r.signalees.map((q) => (
            <LigneDeQuestion
              key={q.id}
              id={q.id}
              enonce={q.enonce}
              detail={`${pluriel(q.n, "signalement")}${q.avecRaison < q.n ? `, dont ${fr.format(q.avecRaison)} avec une raison` : ""}`}
            />
          ))}
        </Colonne>
      </div>
      <Matieres matieres={r.matieres} />
      <div className="px-[18px] py-3">
        <p className={`${TITRE} mb-2`}>Ce que vaut la mise : à chaque certitude, combien de bonnes réponses</p>
        {r.certitudes.length === 0 ? (
          <p className="text-(--pale)">Aucune réponse sur la période.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {r.certitudes.map((c) => (
              <li key={c.certitude ?? "aucune"} className="grid grid-cols-[170px_minmax(0,1fr)_200px] items-center gap-3 text-[13px] max-[560px]:grid-cols-[120px_minmax(0,1fr)]">
                <span className="truncate text-(--doux)">
                  {c.certitude ? `${CONFIDENCE_BY_VALUE[c.certitude].emoji} ${dico.commun.certitudes[c.certitude]}` : "Sans mise"}
                </span>
                <span className="h-2 rounded-full bg-(--plan-2)">
                  <span className="block h-full rounded-full bg-(--vert)" style={{ width: `${(c.justes / Math.max(1, c.n)) * 100}%` }} />
                </span>
                <span className="text-right text-[12.5px] text-(--pale) tabular-nums max-[560px]:col-span-full max-[560px]:text-left">
                  <b className="font-semibold text-(--texte)">{taux(c.justes, c.n)}</b> juste · {pluriel(c.n, "réponse")}
                </span>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-[12.5px] text-(--pale)">
          Une mise bien calibrée réussit plus souvent quand on est plus sûr. « Sans mise » : une réponse donnée sans certitude choisie.
        </p>
      </div>
    </Bloc>
  );
}

const NOMS_D_ETAPE = { accueil: "Accueil vu", essai: "Essai joué", pseudo: "Pseudo choisi", partie: "Partie commencée", fin: "Partie finie" } as const;
const COLONNES = ["Accueil", "Essai", "Pseudo", "Partie", "Finie"];
const VALEURS: Record<string, string> = { mobile: "Mobile", ordinateur: "Ordinateur", tablette: "Tablette", ...LANGUES };

/** Par où passe qui découvre le jeu (lib/debug/arrivees.ts) : cinq étapes, puis la même chose par appareil, source et langue. */
export function TunnelDArrivee({ tunnel, periode }: { tunnel: Tunnel; periode: Periode }) {
  const max = Math.max(1, ...tunnel.etapes.map((e) => e.n));
  const depuis = tunnel.depuis && new Date(tunnel.depuis).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
  return (
    <Bloc titre="Tunnel d’arrivée" nb={libelleDePeriode(periode)} data-tunnel-d-arrivee="">
      <p className={`${NOTE} border-b border-(--trait)`}>
        {depuis
          ? `Mesuré depuis le ${depuis}, le premier relevé : les périodes d’avant sont vides.`
          : "Rien de mesuré pour l’instant : la mesure commence le jour de sa mise en ligne, et les périodes d’avant resteront vides."}
      </p>
      <ul className="flex flex-col gap-1.5 px-[18px] py-3">
        {tunnel.etapes.map((e, i) => {
          const precedente = i > 0 ? tunnel.etapes[i - 1].n : null;
          return (
            <li key={e.etape} className="grid grid-cols-[130px_minmax(0,1fr)_48px_190px] items-center gap-3 text-[13px] max-[700px]:grid-cols-[110px_minmax(0,1fr)_40px]">
              <span className="truncate text-(--doux)">{NOMS_D_ETAPE[e.etape]}</span>
              <span className="h-2 rounded-full bg-(--plan-2)">
                <span className="block h-full rounded-full bg-(--violet)" style={{ width: `${(e.n / max) * 100}%` }} />
              </span>
              <span className="text-right font-semibold tabular-nums">{fr.format(e.n)}</span>
              <span className="text-[12.5px] text-(--pale) tabular-nums max-[700px]:col-span-full">
                {precedente !== null && <>{taux(e.n, precedente)} de l’étape d’avant · </>}
                <Ecart actuel={e.n} avant={e.avant} />
                {e.avant > 0 && <> ({fr.format(e.avant)} avant)</>}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="overflow-x-auto border-t border-(--trait)">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={TH}>Répartition</th>
              {COLONNES.map((c) => (
                <th key={c} className={`${TH} text-right`}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          {tunnel.repartitions.map((r) => (
            <tbody key={r.titre}>
              <tr>
                <th colSpan={6} className={`${TD} text-left text-[12.5px] font-medium text-(--pale)`}>
                  {r.titre}
                </th>
              </tr>
              {r.lignes.length === 0 ? (
                <tr>
                  <td colSpan={6} className={`${TD} text-(--pale)`}>
                    Rien sur la période.
                  </td>
                </tr>
              ) : (
                r.lignes.map((l) => (
                  <tr key={l.cle}>
                    <td className={`${TD} max-w-[220px] truncate`}>{VALEURS[l.cle] ?? l.cle}</td>
                    {l.n.map((n, i) => (
                      <td key={i} className={`${TD} text-right tabular-nums ${n === 0 ? "text-(--pale)" : ""}`}>
                        {fr.format(n)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          ))}
        </table>
      </div>
      <p className={`${NOTE} border-t border-(--trait)`}>
        Un navigateur compte une fois par étape, le jour de son passage — un cookie anonyme, gardé 13 mois, sans lien avec le pseudo. La source est
        celle de la première étape : le site d’où l’on vient, l’utm_source d’un lien, « invitation » pour un lien /rejoindre — qui mène au pseudo
        sans passer par l’accueil. Ni robots, ni navigateurs qui refusent la mesure, ni l’administration ou la préproduction.
      </p>
    </Bloc>
  );
}
