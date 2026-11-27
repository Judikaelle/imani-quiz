import { enTexte } from "@/lib/apparence";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { AnimationsPanel } from "@/components/debug/animations-panel";
import { AstucesDeLot } from "@/components/debug/astuces-de-lot";
import { Banc } from "@/components/debug/banc/banc";
import { JournalErreurs } from "@/components/debug/journal-erreurs";
import { ReseauPanel } from "@/components/debug/reseau-panel";
import { ProgressionDuCorpus } from "@/components/debug/progression-du-corpus";
import { QuestionsTable } from "@/components/debug/questions-table";
import { RevueDesDessins } from "@/components/debug/revue-des-dessins";
import { ScoreSimulator } from "@/components/debug/score-simulator";
import { Signalements } from "@/components/debug/signalements";
import { GamepadDiagnostic } from "@/components/quiz/gamepad-diagnostic";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { VERSION } from "@/lib/changelog";
import { chargerLaRelecture } from "@/lib/corpus/relecture";
import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";
import { compterErreurs, listerErreurs } from "@/lib/erreurs/journal";
import { peutDebugger } from "@/lib/debug/acces";
import { ONGLETS, OUTILS, lienDOnglet, ongletDemande, outilDemande } from "@/lib/debug/onglets";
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
import { compterARelire, getCorpusStats, getJeuStats } from "@/lib/debug/stats";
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
  }>;
}) {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) notFound();

  const params = await searchParams;
  const onglet = ongletDemande(params.onglet);
  const outil = outilDemande(params.outil, params.onglet);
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
  const corpusOuvert = onglet === "corpus";
  const systeme = onglet === "systeme";
  // La progression d'abord : c'est elle qui sait ce qui reste, que la fouille liste.
  const avancee = corpusOuvert ? await chargerLaProgression() : null;
  const [corpus, jeu, tousLesThemes, trouvees] = await Promise.all([
    corpusOuvert ? getCorpusStats() : null,
    // Les chiffres des parties de tous les comptes : l'écran Statistiques ne
    // montre que celles de qui le regarde. Ils vivent dans Système.
    systeme ? getJeuStats() : null,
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
    systeme ? listerErreurs(40) : [],
    systeme ? compterErreurs() : { total: 0, derniere: null },
  ]);

  // Debug › Astuces : un lot, une vue, une page — et le bilan de chaque lot.
  const relecture = onglet === "astuces" ? await chargerLaRelecture(params.lot, params.vue, page) : null;

  // Debug › Dessins : une requête, toutes les questions dessinées d'un coup.
  const revue = onglet === "dessins" ? await chargerLaRevueDesDessins() : null;

  const vueSignalements = params.vue === "traitees" ? "traitees" : params.vue === "a-relire" ? "a-relire" : "a-traiter";
  const signalementsOuverts = onglet === "signalements";
  const [signalees, aRelire, compteARelire, aTraiter] = await Promise.all([
    signalementsOuverts && vueSignalements !== "a-relire"
      ? listerQuestionsSignalees({ traitees: vueSignalements === "traitees" })
      : [],
    // Les « à relire » de Hyphe : sa relecture automatique, pas des joueurs.
    signalementsOuverts && vueSignalements === "a-relire" ? chercherQuestions("signalees", null, null, page) : null,
    signalementsOuverts ? compterARelire() : 0,
    // Le compte, lui, part sur tous les onglets : c'est la pastille qui dit
    // qu'il y a quelque chose à lire, sans avoir à venir voir.
    compterQuestionsATraiter(),
  ]);

  return (
    <>
      <DuelStage />
      <ViewTransition {...navTransition}>
        {/* Le Banc prend toute la largeur : c'est une paillasse, et deux
            colonnes de vide de part et d'autre lui coûtent la moitié de la
            scène qu'on est venu regarder. Les autres onglets se lisent comme
            du texte et gardent leur colonne mesurée. */}
        {/* Le Banc tient dans la fenêtre, et ne la fait pas défiler : on y
            règle en REGARDANT, et une scène qui s'échappe par le haut dès
            qu'on descend chercher un curseur annule tout l'intérêt. C'est
            donc le panneau de droite qui défile, seul, quand ses réglages
            débordent. Les autres onglets se lisent comme du texte et gardent
            le défilement ordinaire de la page. */}
        <div
          className={`relative z-10 mx-auto w-full py-8 ${
            onglet === "regler" ? "flex h-dvh max-w-none flex-col overflow-hidden px-6 pb-4" : "max-w-6xl px-10 py-10"
          }`}
        >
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
                {o.id === "signalements" && aTraiter > 0 && (
                  <span
                    className="ml-2 rounded-full px-1.5 text-xs text-[var(--candy-ink)]"
                    style={{ background: "var(--candy-lose)" }}
                    aria-label={`${aTraiter} à traiter`}
                  >
                    {aTraiter}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          {onglet === "corpus" && corpus && (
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

          {onglet === "eprouver" && (
            <div className="flex flex-col gap-6">
              {/* Un outil à la fois, choisi dans l'adresse.
                  Les quatre d'alors, montés ensemble, faisaient une page entière à
                  hydrater — le panneau des pièces monte à lui seul le
                  décompte, la course, le tableau et la frappe — et deux
                  parcours sont tombés en dépassement de temps le jour où la
                  section les a réunis. */}
              <nav aria-label="Outils d'épreuve" className="flex flex-wrap gap-2">
                {OUTILS.map((o) => (
                  <Link
                    key={o.id}
                    href={`/debug?onglet=eprouver&outil=${o.id}`}
                    aria-current={outil === o.id ? "page" : undefined}
                    className="rounded-lg border-2 px-3 py-1.5 text-xs font-black"
                    style={
                      outil === o.id
                        ? { background: "var(--accent)", borderColor: "var(--candy-magic)", color: "var(--foreground)" }
                        : { background: "var(--card)", borderColor: "var(--border)", color: "var(--muted-foreground)" }
                    }
                  >
                    {o.label}
                  </Link>
                ))}
              </nav>

              {outil === "pieces" && <AnimationsPanel />}
              {outil === "bareme" && <ScoreSimulator />}
            </div>
          )}

          {/* Le Banc : le profil du reveal, réglé en le regardant tourner.
              C'est la porte qu'on vient ouvrir. */}
          {onglet === "regler" && <Banc />}

          {onglet === "signalements" && (
            <Signalements
              questions={signalees}
              vue={vueSignalements}
              aRelire={aRelire && { ...aRelire, pages: nombreDePages(aRelire.total) }}
              compteARelire={compteARelire}
              page={page}
            />
          )}

          {onglet === "systeme" && (
            <div className="flex flex-col gap-8">
              {/* Les erreurs d'abord : c'est la question qu'on se pose en
                  arrivant ici, et la seule dont la réponse peut être « oui,
                  hier soir, chez l'autre ». */}
              <section>
                <h2 className="mb-3 text-xl font-black">Erreurs remontées</h2>
                <JournalErreurs erreurs={erreurs} total={compteErreurs.total} />
              </section>

              {/* Les parties de tous les comptes, venues du Corpus le 5 octobre
                  2026 : les Statistiques ne montrent que celles de qui les
                  regarde. */}
              {jeu && (
                <section>
                  <h2 className="mb-1 text-xl font-black">Parties</h2>
                  <p className="mb-3 text-xs text-muted-foreground">
                    Vrais comptes seulement : ni démonstration, ni parties fabriquées ici, ni réponses des bots.
                  </p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                    {/* Le duel est retiré depuis le 4 octobre 2026 : ses trois
                        chiffres ne bougent plus, ils disent ce qui a été joué. */}
                    <Chiffre valeur={jeu.duels} quoi="duels (retirés)" />
                    <Chiffre valeur={jeu.duelsTermines} quoi="duels terminés" />
                    <Chiffre valeur={jeu.playoffs} quoi="Playoffs en duel" />
                    <Chiffre valeur={jeu.multi} quoi="parties à plusieurs" />
                    <Chiffre valeur={jeu.reponses} quoi="réponses des joueurs" />
                    <Chiffre
                      valeur={jeu.reponses ? `${Math.round((jeu.bonnesReponses / jeu.reponses) * 100)} %` : "—"}
                      quoi="de réussite"
                    />
                  </div>
                </section>
              )}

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
