import Link from "next/link";
import { VERSION } from "@/lib/changelog";
import { lienDOnglet } from "@/lib/debug/onglets";
import type { JourDErreurs, JourDeFrequentation, SanteDUneBase, Surveillance } from "@/lib/surveillance/donnees";
import { BoutonTesterLAlerte } from "./bouton-tester-l-alerte";

/**
 * Debug › Tableau de bord : le site tient-il, ce qui attend, qui joue, ce qui
 * casse, ce que ça coûte. Tout vient de nos propres tables
 * (lib/surveillance/donnees.ts) — et l'estimation des appels, de la cadence
 * de chaque mode (estimation.ts).
 *
 * Un écran du debug : il reste en français, comme les autres.
 */

const fr = new Intl.NumberFormat("fr-FR");
/** « 1 partie », « 2 parties », « 0 partie » — le pluriel français commence à deux. */
const nb = (n: number, un: string, plusieurs = `${un}s`) => `${fr.format(n)} ${n >= 2 ? plusieurs : un}`;
const jourCourt = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });

function Voyant({ ok, attente = false }: { ok: boolean; attente?: boolean }) {
  const ton = attente ? "var(--candy-gold)" : ok ? "var(--candy-win)" : "var(--candy-lose)";
  return (
    <span aria-hidden="true" className="relative inline-flex size-3">
      {ok && !attente && <span className="absolute inline-flex size-full animate-ping rounded-full opacity-40" style={{ background: ton }} />}
      <span className="relative inline-flex size-3 rounded-full" style={{ background: ton }} />
    </span>
  );
}

function Carte({ titre, children, ton }: { titre: string; children: React.ReactNode; ton?: string }) {
  return (
    <div className="candy-panel flex flex-col gap-1 px-5 py-4" style={ton ? { borderColor: ton } : undefined}>
      <p className="text-xs font-black uppercase tracking-[0.15em] text-muted-foreground">{titre}</p>
      {children}
    </div>
  );
}

function Base({ nom, base }: { nom: string; base: SanteDUneBase }) {
  return (
    <Carte titre={nom} ton={base.ok ? undefined : "var(--candy-lose)"}>
      <p className="flex items-center gap-2 text-2xl font-black">
        <Voyant ok={base.ok} />
        {base.ok ? "répond" : "muette"}
      </p>
      <p className="text-xs tabular-nums text-muted-foreground">aller-retour : {fr.format(base.ms)} ms</p>
    </Carte>
  );
}

/** Des barres, une par jour : la hauteur est la valeur, le dernier jour est aujourd'hui. */
function Barres({
  jours,
  series,
  nom,
}: {
  jours: string[];
  series: { valeurs: number[]; ton: string; nom: string }[];
  nom: string;
}) {
  const totaux = jours.map((_, i) => series.reduce((s, serie) => s + serie.valeurs[i], 0));
  const max = Math.max(1, ...totaux);
  const L = 560;
  const H = 120;
  const pas = L / jours.length;
  const largeur = pas * 0.62;
  return (
    <figure>
      <svg viewBox={`0 0 ${L} ${H + 22}`} role="img" aria-label={nom} className="w-full overflow-visible">
        <line x1={0} x2={L} y1={H} y2={H} stroke="var(--border)" strokeWidth={2} />
        {jours.map((jour, i) => {
          let y = H;
          const x = i * pas + (pas - largeur) / 2;
          return (
            <g key={jour}>
              <title>{`${jourCourt(jour)} : ${series.map((s) => `${s.valeurs[i]} ${s.nom}`).join(", ")}`}</title>
              {series.map((serie) => {
                const h = (serie.valeurs[i] / max) * (H - 8);
                y -= h;
                return h > 0 ? <rect key={serie.nom} x={x} y={y} width={largeur} height={h} rx={4} fill={serie.ton} /> : null;
              })}
              {totaux[i] > 0 && (
                <text x={x + largeur / 2} y={y - 4} textAnchor="middle" fontSize={11} fontWeight={800} fill="var(--foreground)">
                  {totaux[i]}
                </text>
              )}
              {(i % 2 === jours.length % 2 || i === jours.length - 1) && (
                <text x={x + largeur / 2} y={H + 16} textAnchor="middle" fontSize={10} fill="var(--muted-foreground)">
                  {i === jours.length - 1 ? "auj." : jourCourt(jour)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {series.length > 1 && (
        <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-muted-foreground">
          {series.map((s) => (
            <span key={s.nom} className="flex items-center gap-1.5">
              <i className="inline-block size-2.5 rounded-sm" style={{ background: s.ton }} />
              {s.nom}
            </span>
          ))}
        </figcaption>
      )}
    </figure>
  );
}

function Jauge({ valeur, projection, quota }: { valeur: number; projection: number; quota: number }) {
  const p = (n: number) => Math.min(100, (n / quota) * 100);
  const ton = projection >= quota ? "var(--candy-lose)" : projection >= quota * 0.5 ? "var(--candy-gold)" : "var(--candy-win)";
  return (
    <div>
      <div
        role="meter"
        aria-label="Appels de fonction estimés ce mois-ci, sur le quota de l'offre gratuite"
        aria-valuemin={0}
        aria-valuemax={quota}
        aria-valuenow={valeur}
        className="relative h-5 w-full overflow-hidden rounded-full border-2 border-border bg-card"
      >
        <div className="absolute inset-y-0 left-0 rounded-full opacity-35" style={{ width: `${p(projection)}%`, background: ton }} />
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(p(valeur), valeur > 0 ? 1 : 0)}%`, background: ton }} />
        <div className="absolute inset-y-0 border-l-2 border-dashed border-[var(--muted-foreground)]" style={{ left: "50%" }} title="50 % : prévoir l'offre Pro" />
      </div>
      <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-xs tabular-nums text-muted-foreground">
        <span>
          <b className="text-foreground">{fr.format(valeur)}</b> à ce jour · projection fin de mois <b className="text-foreground">{fr.format(projection)}</b>
        </span>
        <span>quota gratuit : {fr.format(quota)} · {p(projection).toFixed(1)} %</span>
      </div>
    </div>
  );
}

/** Une ligne de « À traiter » : le compte, et le lien vers l'onglet qui le traite. */
function ATraiter({ n, quoi, href, ton }: { n: number; quoi: string; href: string; ton: string }) {
  return (
    <Carte titre={quoi} ton={n > 0 ? ton : undefined}>
      <p className="flex items-center gap-2 text-2xl font-black tabular-nums">
        <Voyant ok={n === 0} attente={n > 0 && ton !== "var(--candy-lose)"} />
        {n}
      </p>
      <Link href={href} className="text-xs font-bold text-[var(--candy-magic)] underline">
        ouvrir ›
      </Link>
    </Carte>
  );
}

export function TableauDeBord({
  donnees,
  url,
  aTraiter,
  preprod,
  livraison,
  purge,
}: {
  donnees: Surveillance;
  url: string;
  aTraiter: { signalements: number; retours: number };
  /** La version servie en préproduction, ou null si elle n'a pas répondu. */
  preprod: string | null;
  /** La livraison servie, d'après le journal — et le commit, si Vercel l'expose. */
  livraison: { date: string; heure?: string; pousseur: string; commit: string | null };
  purge: { horaire: string; branchee: boolean };
}) {
  const { sante, frequentation, periodes, erreurs, consommation, alertesBranchees } = donnees;
  const jours = frequentation.map((f) => f.jour);
  const somme = (cle: keyof Omit<JourDeFrequentation, "jour">) => frequentation.reduce((s, f) => s + f[cle], 0);
  const sommeErreurs = (cle: keyof Omit<JourDErreurs, "jour">) => erreurs.reduce((s, e) => s + e[cle], 0);
  const pannesDuJour = erreurs.at(-1)?.serveur ?? 0;
  const dateDeLivraison = new Date(`${livraison.date}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <div data-tableau-de-bord="" className="flex flex-col gap-8">
      <section>
        <h2 className="mb-1 flex items-center gap-3 text-xl font-black">
          <Voyant ok={sante.ok} />
          {sante.ok ? "Tout répond" : "Quelque chose ne répond plus"}
        </h2>
        <p className="mb-3 text-xs text-muted-foreground">Relevé à l’ouverture de cette page. Le même que lit le service de surveillance externe.</p>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Carte titre="Version servie">
            <p className="text-2xl font-black tabular-nums">{VERSION}</p>
            <p className="text-xs text-muted-foreground">
              livrée le {dateDeLivraison}
              {livraison.heure && ` à ${livraison.heure}`} par {livraison.pousseur} · région {sante.region}
              {livraison.commit && (
                <>
                  {" "}
                  · <code>{livraison.commit}</code>
                </>
              )}
            </p>
          </Carte>
          <Carte titre="Préproduction" ton={preprod ? undefined : "var(--candy-gold)"}>
            <p className="text-2xl font-black tabular-nums">{preprod ?? "injoignable"}</p>
            <p className="text-xs text-muted-foreground">
              {preprod === null ? "pas de réponse de son /api/sante" : preprod === VERSION ? "la même que la production" : "diffère de la production"}
            </p>
          </Carte>
          <Base nom="Base de jeu" base={sante.jeu} />
          <Base nom="Base de questions" base={sante.questions} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-black">À traiter</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <ATraiter n={aTraiter.signalements} quoi="Signalements" href={lienDOnglet("boite")} ton="var(--candy-gold)" />
          <ATraiter n={aTraiter.retours} quoi="Retours" href={lienDOnglet("boite")} ton="var(--candy-gold)" />
          <ATraiter n={pannesDuJour} quoi="Pannes du serveur aujourd’hui" href={lienDOnglet("erreurs")} ton="var(--candy-lose)" />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-xl font-black">Fréquentation</h2>
        <div className="grid gap-3 md:grid-cols-2">
          {periodes.map((p) => (
            <Carte key={p.jours} titre={`${p.jours} derniers jours`}>
              <p className="text-2xl font-black tabular-nums">{nb(p.joueurs, "personne")}</p>
              <p className="text-xs text-muted-foreground">
                dont {nb(p.invites, "identité")} sans compte — une par connexion, pas une par personne
              </p>
              <p className="text-xs tabular-nums text-muted-foreground">
                {nb(p.classique, "partie")} de Multijoueur · {nb(p.royale, "Battle Royale", "Battle Royale")} · {nb(p.seances, "séance")} d’Entraînement
              </p>
            </Carte>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-xl font-black">Qui joue</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Personnes distinctes par jour, bots exclus — {nb(somme("humains"), "présence")}, {nb(somme("classique"), "partie")} de Multijoueur,{" "}
          {nb(somme("royale"), "Battle Royale", "Battle Royale")} et {nb(somme("seances"), "séance")} d’Entraînement sur 14 jours.
        </p>
        <div className="candy-panel grid gap-6 px-5 py-4 lg:grid-cols-2">
          <Barres jours={jours} nom="Joueurs humains par jour" series={[{ valeurs: frequentation.map((f) => f.humains), ton: "var(--candy-magic)", nom: "joueurs" }]} />
          <Barres
            jours={jours}
            nom="Parties et séances par jour"
            series={[
              { valeurs: frequentation.map((f) => f.classique), ton: "var(--candy-p1)", nom: "Multijoueur" },
              { valeurs: frequentation.map((f) => f.royale), ton: "var(--candy-gold)", nom: "Battle Royale" },
              { valeurs: frequentation.map((f) => f.seances), ton: "var(--candy-win)", nom: "Entraînement" },
            ]}
          />
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-xl font-black">Ce qui casse</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Les erreurs du journal, par jour et par origine. Le détail de chacune est dans l’onglet{" "}
          <Link href={lienDOnglet("erreurs")} className="font-bold underline">
            Erreurs
          </Link>
          .
        </p>
        <div className="candy-panel grid items-center gap-6 px-5 py-4 lg:grid-cols-2">
          {sommeErreurs("serveur") + sommeErreurs("navigateur") === 0 ? (
            <p className="py-10 text-center text-sm font-black text-muted-foreground">Aucune erreur sur 14 jours.</p>
          ) : (
            <Barres
              jours={jours}
              nom="Erreurs par jour"
              series={[
                { valeurs: erreurs.map((e) => e.serveur), ton: "var(--candy-lose)", nom: "pannes du serveur" },
                { valeurs: erreurs.map((e) => e.navigateur), ton: "var(--candy-p2)", nom: "rapports des navigateurs" },
              ]}
            />
          )}
          <div className="grid grid-cols-2 gap-3">
            <Carte titre="Pannes du serveur" ton={sommeErreurs("serveur") > 0 ? "var(--candy-lose)" : undefined}>
              <p className="text-3xl font-black tabular-nums">{sommeErreurs("serveur")}</p>
              <p className="text-xs text-muted-foreground">sur 14 jours</p>
            </Carte>
            <Carte titre="Rapports des navigateurs">
              <p className="text-3xl font-black tabular-nums">{sommeErreurs("navigateur")}</p>
              <p className="text-xs text-muted-foreground">sur 14 jours</p>
            </Carte>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-xl font-black">Ce que ça coûte</h2>
        <p className="mb-3 text-xs text-muted-foreground">
          Appels de fonction Vercel <b>estimés</b> d’après les parties du mois et la cadence de chaque mode : Vercel ne garde l’historique qu’avec
          une option payante. Au-delà du quota, l’offre gratuite suspend le site. Le tableau de bord de Vercel fait foi.
        </p>
        <div className="candy-panel px-5 py-4">
          <Jauge valeur={consommation.duMois} projection={consommation.projection} quota={consommation.quota} />
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-xl font-black">Purge des données</h2>
        <div className="candy-panel px-5 py-4">
          <p className="mb-1 flex items-center gap-2 font-black">
            <Voyant ok={purge.branchee} attente={!purge.branchee} />
            {purge.horaire}
          </p>
          <p className="text-xs text-muted-foreground">
            Le cron de Vercel appelle <code>/api/conservation</code> (lib/db/conservation.ts) :{" "}
            {purge.branchee ? "la variable CRON_SECRET est posée." : "sans la variable CRON_SECRET, la route refuse tout et rien ne se purge."} Ses
            passages ne sont gardés nulle part ici : la date du dernier se lit dans l’onglet Cron Jobs de Vercel.
          </p>
        </div>
      </section>

      <section>
        <h2 className="mb-1 text-xl font-black">Être prévenu</h2>
        <div className="candy-panel grid gap-5 px-5 py-4 md:grid-cols-2">
          <div>
            <p className="mb-1 flex items-center gap-2 font-black">
              <Voyant ok={alertesBranchees} attente={!alertesBranchees} />
              Alerte Discord {alertesBranchees ? "branchée" : "à brancher"}
            </p>
            <p className="mb-3 text-xs text-muted-foreground">
              Chaque panne du serveur sonne sur un salon Discord, une fois par heure au plus pour la même. Le webhook se pose chez Vercel, dans la
              variable <code>ALERTE_DISCORD_WEBHOOK</code>.
            </p>
            {alertesBranchees && <BoutonTesterLAlerte />}
          </div>
          <div>
            <p className="mb-1 font-black">Le site répond-il ?</p>
            <p className="mb-2 text-xs text-muted-foreground">
              Un service externe (UptimeRobot, Better Stack…) interroge cette adresse toutes les cinq minutes, et sonne si elle ne répond pas 200 :
            </p>
            <code className="block break-all rounded-xl border-2 border-border bg-card px-3 py-2 text-xs">{url}</code>
          </div>
        </div>
      </section>
    </div>
  );
}
