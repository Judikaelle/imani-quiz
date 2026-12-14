import { compterRetoursATraiter, listerRetours } from "@/lib/retours/retours";
import { enTexte } from "@/lib/apparence";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { AstucesDeLot } from "@/components/debug/astuces-de-lot";
import { BancDeLArene } from "@/components/debug/banc-de-l-arene";
import { JournalErreurs } from "@/components/debug/journal-erreurs";
import { ReseauPanel } from "@/components/debug/reseau-panel";
import { ProgressionDuCorpus } from "@/components/debug/progression-du-corpus";
import { QuestionsTable } from "@/components/debug/questions-table";
import { RevueDesDessins } from "@/components/debug/revue-des-dessins";
import { AutocollantAEprouver } from "@/components/debug/autocollant-a-eprouver";
import { BoiteDeReception, type VueDeLaBoite } from "@/components/debug/boite-de-reception";
import { JoueursPanel } from "@/components/debug/joueurs";
import { JournalDuChantier } from "@/components/debug/journal-du-chantier";
import { TableauDeBord } from "@/components/debug/surveillance";
import { chargerLaSurveillance, horaireDuCron, versionDistante } from "@/lib/surveillance/donnees";
import { chargerLesJoueurs } from "@/lib/debug/joueurs";
import vercel from "@/vercel.json";
import { headers } from "next/headers";
import { GamepadDiagnostic } from "@/components/quiz/gamepad-diagnostic";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { CHANGELOG, VERSION } from "@/lib/changelog";
import { chargerLaRelecture } from "@/lib/corpus/relecture";
import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";
import { compterErreurs, listerErreurs } from "@/lib/erreurs/journal";
import { peutDebugger } from "@/lib/debug/acces";
import { ONGLETS, SECTIONS_DU_CONTENU, lienDOnglet, lienDuContenu, ongletDemande, sectionDuContenu } from "@/lib/debug/onglets";
import { filtreDeDouteDemande, questionsEnDoute } from "@/lib/debug/doutes";
import { lotDemande } from "@/lib/debug/lots";
import {
  chercherQuestions,
  FILTRES_DE_NIVEAU,
  type FiltreDeNiveau,
  nombreDePages,
  ORIGINES,
  type Origine,
  STATUTS,
  type Statut,
} from "@/lib/debug/questions";
import { chargerLaProgression, resteDemande } from "@/lib/debug/progression";
import { dernieresRetouches } from "@/lib/debug/retouche";
import { chargerLaRevueDesDessins } from "@/lib/debug/revue-des-dessins";
import { compterARelire, getCorpusStats } from "@/lib/debug/stats";
import { playerName } from "@/lib/duel/display";
import { navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";
import { compterQuestionsATraiter, listerQuestionsSignalees } from "@/lib/signalements/queries";

/**
 * Le mode debug, réservé aux comptes nommés.
 *
 * `notFound()` plutôt qu'une redirection ou un message : un compte de
 * démonstration n'a pas à apprendre que cet écran existe. La garde est ici,
 * côté serveur, et non seulement sur le lien du menu — masquer une entrée ne
 * ferme pas une adresse.
 *
 * Les onglets vivent dans l'adresse et non dans un état de composant. Une vue
 * se partage alors d'un lien, se retrouve dans l'historique, et survit à un
 * rechargement — ce qu'on attend d'un outil de mise au point, où l'on revient
 * dix fois sur le même écran.
 */

function Chiffre({ valeur, quoi, ton }: { valeur: number | string; quoi: string; ton?: string }) {
  return (
    <div className="candy-panel px-4 py-3">
      <p className="text-2xl font-black tabular-nums" style={{ color: enTexte(ton) ?? "var(--foreground)" }}>
        {valeur}
      </p>
      <p className="text-xs text-muted-foreground">{quoi}</p>
    </div>
  );
}

export default async function DebugPage({
  searchParams,
}: {
  searchParams: Promise<{
    onglet?: string;
    outil?: string;
    statut?: string;
    theme?: string;
    q?: string;
    niveau?: string;
    lot?: string;
    doute?: string;
    origine?: string;
    dessin?: string;
    reste?: string;
    page?: string;
    vue?: string;
    section?: string;
  }>;
}) {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) notFound();

  const params = await searchParams;
  const onglet = ongletDemande(params.onglet);
  // Le Contenu a trois vues ; un ancien « ?onglet=astuces » ouvre la sienne.
  const section = onglet === "contenu" ? sectionDuContenu(params.onglet, params.section) : null;
  const statut = (STATUTS.includes(params.statut as Statut) ? params.statut : "toutes") as Statut;
  const theme = params.theme || null;
  const texte = params.q?.trim() || null;
  const niveau = FILTRES_DE_NIVEAU.includes(params.niveau as FiltreDeNiveau) ? (params.niveau as FiltreDeNiveau) : null;
  // Un lot inconnu de lib/debug/lots.ts ne filtre rien, plutôt que de tout vider.
  const lot = lotDemande(params.lot);
  const doute = filtreDeDouteDemande(params.doute);
  const origine = ORIGINES.includes(params.origine as Origine) ? (params.origine as Origine) : null;
  const dessin = params.dessin === "avec" ? "avec" : null;
  const reste = resteDemande(params.reste);
  const page = Math.max(1, Number(params.page) || 1);

  /*
   * Chaque onglet ne paie que SES requêtes.
   *
   * Le commentaire le disait déjà ; le code, non. Les trois agrégats du
   * corpus — six comptages sur la base de contenu, deux sur celle du jeu —
   * partaient sur tous les onglets, Banc compris, c'est-à-dire sur celui où
   * l'on passe ses soirées et où ils ne servent à rien.
   */
  const corpusOuvert = section === "corpus";
  const tableauOuvert = onglet === "tableau";
  // La progression d'abord : c'est elle qui sait ce qui reste, que la fouille liste.
  const avancee = corpusOuvert ? await chargerLaProgression() : null;
  const [corpus, tousLesThemes, trouvees] = await Promise.all([
    corpusOuvert ? getCorpusStats() : null,
    corpusOuvert ? listQuizThemes() : [],
    corpusOuvert
      ? chercherQuestions(statut, theme, texte, page, {
          niveau,
          ids: lot?.questions ?? null,
          doutes: doute ? questionsEnDoute(doute) : null,
          dessinees: dessin ? Object.keys(DESSIN_DU_CORPUS) : null,
          restantes: reste && avancee ? avancee.etapes[reste].restantes : null,
          origine,
        })
      : null,
  ]);
  // Les thèmes que le jeu propose, et eux seuls : les types des fiches de
  // Hyphe (« concept », « mot-anglais »…) ne sont joués nulle part.
  const themes = tousLesThemes.filter((t) => t.slug.startsWith("cg-"));
  // Les retouches des seules questions de la page : une requête sur la base de
  // jeu, vingt identifiants au plus.
  const retouches = trouvees ? await dernieresRetouches(trouvees.questions.map((q) => q.id)) : new Map();
  const [erreurs, compteErreurs] = await Promise.all([
    onglet === "erreurs" ? listerErreurs(40) : [],
    onglet === "erreurs" ? compterErreurs() : { total: 0, derniere: null },
  ]);

  // Debug › Contenu › Astuces : un lot, une vue, une page — et le bilan de chaque lot.
  const relecture = section === "astuces" ? await chargerLaRelecture(params.lot, params.vue, page) : null;

  // Debug › Tableau de bord : la santé des bases, la fréquentation, les erreurs,
  // l'estimation des appels — et la version de la préproduction, qui attend
  // au plus deux secondes et demie, en même temps que le reste.
  const [surveillance, preprod] = tableauOuvert
    ? await Promise.all([chargerLaSurveillance(), versionDistante("https://imani-quiz-preprod.vercel.app/api/sante")])
    : [null, null];
  const hote = (await headers()).get("host") ?? "tricky-quiz.vercel.app";
  const urlDeSante = `${hote.startsWith("localhost") || hote.startsWith("127.") ? "http" : "https"}://${hote}/api/sante`;

  // Debug › Contenu › Dessins : une requête, toutes les questions dessinées d'un coup.
  const revue = section === "dessins" ? await chargerLaRevueDesDessins() : null;

  // Debug › Joueurs : quatre lectures bornées, seulement ici.
  const joueurs = onglet === "joueurs" ? await chargerLesJoueurs() : null;

  // « traitees » était la vue des signalements, « traites » celle des retours : les deux mènent aux traités.
  const vueBoite: VueDeLaBoite = params.vue === "traites" || params.vue === "traitees" ? "traites" : params.vue === "a-relire" ? "a-relire" : "a-traiter";
  const boiteOuverte = onglet === "boite";
  const [signalees, retours, aRelire, compteARelire, aTraiter, retoursATraiter] = await Promise.all([
    boiteOuverte && vueBoite !== "a-relire" ? listerQuestionsSignalees({ traitees: vueBoite === "traites" }) : [],
    boiteOuverte && vueBoite !== "a-relire" ? listerRetours(vueBoite === "traites") : [],
    // Les « à relire » de Hyphe : sa relecture automatique, pas des joueurs.
    boiteOuverte && vueBoite === "a-relire" ? chercherQuestions("signalees", null, null, page) : null,
    boiteOuverte ? compterARelire() : 0,
    // Les comptes, eux, partent sur tous les onglets : ce sont les pastilles
    // qui disent qu'il y a quelque chose à lire, sans avoir à venir voir.
    compterQuestionsATraiter(),
    compterRetoursATraiter(),
  ]);

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        <div className="relative z-10 mx-auto w-full max-w-6xl px-10 py-10">
          <div className="mb-6 flex flex-wrap items-baseline gap-x-6 gap-y-2">
            <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-magic)" }}>
              Debug
            </h1>
            <p className="text-sm text-muted-foreground">
              Les vrais composants et les vrais calculs du jeu, à la demande. Rien n&apos;est simulé.
            </p>
          </div>

          <nav aria-label="Sections du debug" className="mb-7 flex flex-wrap gap-2">
            {ONGLETS.map((o) => (
              <Link
                key={o.id}
                href={lienDOnglet(o.id)}
                aria-current={onglet === o.id ? "page" : undefined}
                className="candy-btn px-5 py-2 text-sm"
                style={
                  onglet === o.id
                    ? { background: "var(--candy-magic)", borderColor: "var(--candy-p1-deep)", color: "#fff" }
                    : { background: "var(--card)", borderColor: "var(--border)" }
                }
              >
                {o.label}
                {o.id === "boite" && retoursATraiter > 0 && (
                  <span className="ml-2 rounded-full px-1.5 text-xs text-[var(--candy-ink)]" style={{ background: "var(--candy-gold)" }} aria-label={`${retoursATraiter} retours à traiter`}>
                    {retoursATraiter}
                  </span>
                )}
                {o.id === "boite" && aTraiter > 0 && (
                  <span
                    className="ml-2 rounded-full px-1.5 text-xs text-[var(--candy-ink)]"
                    style={{ background: "var(--candy-lose)" }}
                    aria-label={`${aTraiter} signalements à traiter`}
                  >
                    {aTraiter}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          {section && (
            <nav aria-label="Vues du contenu" className="mb-6 flex flex-wrap gap-2">
              {SECTIONS_DU_CONTENU.map((x) => (
                <Link
                  key={x.id}
                  href={lienDuContenu(x.id)}
                  aria-current={section === x.id ? "page" : undefined}
                  className="rounded-lg border-2 px-3 py-1.5 text-xs font-black"
                  style={
                    section === x.id
                      ? { background: "var(--accent)", borderColor: "var(--candy-magic)", color: "var(--foreground)" }
                      : { background: "var(--card)", borderColor: "var(--border)", color: "var(--muted-foreground)" }
                  }
                >
                  {x.label}
                </Link>
              ))}
            </nav>
          )}

          {corpus && (
            <div className="flex flex-col gap-8">
              <section>
                <h2 className="mb-3 text-xl font-black">Corpus</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Chiffre valeur={corpus.questions} quoi="questions" />
                  <Chiffre valeur={corpus.verifiees} quoi="vérifiées" ton="var(--candy-win)" />
                  <Chiffre valeur={corpus.avecNiveau} quoi="avec niveau" ton="var(--candy-magic)" />
                  <Chiffre valeur={corpus.avecAstuce} quoi="avec astuce" ton="var(--candy-gold)" />
                  <Chiffre valeur={corpus.avecExplication} quoi="avec explication" />
                  {/* Sans couleur d'alerte : une astuce vide est voulue quand il
                      n'existe pas de vraie astuce (passe du 10 octobre 2026). */}
                  <Chiffre valeur={corpus.verifieesSansAstuce} quoi="vérifiées sans astuce" />
                </div>
              </section>

              {avancee && <ProgressionDuCorpus progression={avancee} reste={reste} />}

              {trouvees && (
                <section>
                  <h2 className="mb-3 text-xl font-black">Les questions</h2>
                  <QuestionsTable
                    questions={trouvees.questions}
                    total={trouvees.total}
                    statut={statut}
                    theme={theme}
                    texte={texte}
                    niveau={niveau}
                    lot={lot?.id ?? null}
                    doute={doute}
                    origine={origine}
                    dessin={dessin}
                    reste={reste}
                    page={page}
                    themes={themes}
                    retouches={retouches}
                  />
                </section>
              )}
            </div>
          )}

          {relecture && <AstucesDeLot {...relecture} />}

          {revue && <RevueDesDessins {...revue} />}

          {onglet === "outils" && (
            <div className="flex flex-col gap-8">
              {/* Le vrai projecteur du Multijoueur sur une partie fabriquée,
                  à régler et rembobiner (2 décembre 2026). Il vivait dans
                  « Éprouver », retiré le 4 décembre. */}
              <section>
                <h2 className="mb-3 text-xl font-black">Le reveal de l&apos;Arène</h2>
                <BancDeLArene moi={username ?? "toi"} />
              </section>

              {/* Le brouilleur : on a écrit un sondage qui ralentit et une
                  bande qui prévient sans jamais pouvoir les regarder
                  autrement qu'en coupant vraiment le Wi-Fi. */}
              <section>
                <h2 className="mb-1 text-xl font-black">Réseau</h2>
                <p className="mb-3 text-xs text-muted-foreground">
                  Retarder, perdre ou couper les appels au serveur, pour voir comment le jeu s&apos;en sort.
                </p>
                <div className="candy-card p-5">
                  <ReseauPanel />
                </div>
              </section>

              <section>
                <h2 className="mb-3 text-xl font-black">Manette</h2>
                <div className="candy-card p-5">
                  <GamepadDiagnostic />
                </div>
              </section>

              <AutocollantAEprouver />
            </div>
          )}

          {onglet === "boite" && (
            <BoiteDeReception
              vue={vueBoite}
              signalements={signalees}
              retours={retours}
              aTraiter={{ signalements: aTraiter, retours: retoursATraiter }}
              aRelire={aRelire && { ...aRelire, pages: nombreDePages(aRelire.total) }}
              compteARelire={compteARelire}
              page={page}
            />
          )}

          {onglet === "erreurs" && (
            <section>
              <h2 className="mb-1 text-xl font-black">Erreurs remontées</h2>
              <p className="mb-3 text-xs text-muted-foreground">
                L&apos;écran « Ça a cassé » affiche une « réf. » : c&apos;est l&apos;empreinte de la ligne correspondante, dans son détail.
              </p>
              <JournalErreurs erreurs={erreurs} total={compteErreurs.total} />
            </section>
          )}

          {joueurs && <JoueursPanel {...joueurs} />}

          {onglet === "journal" && <JournalDuChantier journal={CHANGELOG} />}

          {surveillance && (
            <div className="flex flex-col gap-8">
              <TableauDeBord
                donnees={surveillance}
                url={urlDeSante}
                aTraiter={{ signalements: aTraiter, retours: retoursATraiter }}
                preprod={preprod}
                livraison={{
                  date: CHANGELOG[0].date,
                  heure: CHANGELOG[0].heure,
                  pousseur: CHANGELOG[0].pousseur,
                  // Posé par Vercel quand ses variables système sont exposées ; absent en local.
                  commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
                }}
                purge={{ horaire: horaireDuCron(vercel.crons.find((c) => c.path === "/api/conservation")?.schedule ?? "?"), branchee: Boolean(process.env.CRON_SECRET) }}
              />
              <p className="text-xs text-muted-foreground">
                Version {VERSION} · compte {playerName(username!)}
              </p>
            </div>
          )}
        </div>
      </ViewTransition>
    </>
  );
}
