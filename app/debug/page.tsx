import { DateLocale } from "@/components/ui/date-locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ViewTransition } from "react";
import { ouvrirRecapDeDebug, ouvrirRevealDeDebug } from "@/app/debug/actions";
import { AnimationsPanel } from "@/components/debug/animations-panel";
import { Banc } from "@/components/debug/banc/banc";
import { JournalErreurs } from "@/components/debug/journal-erreurs";
import { ReseauPanel } from "@/components/debug/reseau-panel";
import { PartieReglable } from "@/components/debug/partie-reglable";
import { MatchSimulator } from "@/components/debug/match-simulator";
import { QuestionsTable } from "@/components/debug/questions-table";
import { ScoreSimulator } from "@/components/debug/score-simulator";
import { Signalements } from "@/components/debug/signalements";
import { GamepadDiagnostic } from "@/components/quiz/gamepad-diagnostic";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { VERSION } from "@/lib/changelog";
import { compterErreurs, listerErreurs } from "@/lib/erreurs/journal";
import { peutDebugger } from "@/lib/debug/acces";
import { ONGLETS, OUTILS, lienDOnglet, ongletDemande, outilDemande } from "@/lib/debug/onglets";
import { chercherQuestions, STATUTS, type Statut } from "@/lib/debug/questions";
import { getCorpusStats, getJeuStats } from "@/lib/debug/stats";
import { playerName } from "@/lib/duel/display";
import { listDuelHistory } from "@/lib/duel/history";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";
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
      <p className="text-2xl font-black tabular-nums" style={{ color: ton ?? "var(--foreground)" }}>
        {valeur}
      </p>
      <p className="text-xs text-muted-foreground">{quoi}</p>
    </div>
  );
}

export default async function DebugPage({
  searchParams,
}: {
  searchParams: Promise<{ onglet?: string; outil?: string; statut?: string; theme?: string; q?: string; page?: string; vue?: string }>;
}) {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) notFound();

  const params = await searchParams;
  const onglet = ongletDemande(params.onglet);
  const outil = outilDemande(params.outil, params.onglet);
  const statut = (STATUTS.includes(params.statut as Statut) ? params.statut : "toutes") as Statut;
  const theme = params.theme || null;
  const texte = params.q?.trim() || null;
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
  const [corpus, jeu, themes, trouvees] = await Promise.all([
    corpusOuvert ? getCorpusStats() : null,
    corpusOuvert ? getJeuStats() : null,
    corpusOuvert ? listQuizThemes() : [],
    corpusOuvert ? chercherQuestions(statut, theme, texte, page) : null,
  ]);
  const [duels, erreurs, compteErreurs] = await Promise.all([
    // Parties fabriquées comprises : c'est ici qu'on vient les retrouver.
    systeme ? listDuelHistory(username!, { avecDebug: true }).then((h) => h.slice(0, 8)) : [],
    systeme ? listerErreurs(40) : [],
    systeme ? compterErreurs() : { total: 0, derniere: null },
  ]);

  const vueSignalements = params.vue === "traitees" ? "traitees" : "a-traiter";
  const [signalees, aTraiter] = await Promise.all([
    onglet === "signalements" ? listerQuestionsSignalees({ traitees: vueSignalements === "traitees" }) : [],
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
                    className="ml-2 rounded-full px-1.5 text-xs text-white"
                    style={{ background: "var(--candy-lose)" }}
                    aria-label={`${aTraiter} à traiter`}
                  >
                    {aTraiter}
                  </span>
                )}
              </Link>
            ))}
          </nav>

          {onglet === "corpus" && corpus && jeu && (
            <div className="flex flex-col gap-8">
              <section>
                <h2 className="mb-3 text-xl font-black">Corpus</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Chiffre valeur={corpus.questions} quoi="questions" />
                  <Chiffre valeur={corpus.verifiees} quoi="vérifiées" ton="var(--candy-win)" />
                  <Chiffre valeur={corpus.signalees} quoi="signalées" ton="var(--candy-lose)" />
                  <Chiffre valeur={corpus.avecAstuce} quoi="avec astuce" ton="var(--candy-gold)" />
                  <Chiffre valeur={corpus.avecExplication} quoi="avec explication" />
                  <Chiffre
                    valeur={corpus.verifieesSansAstuce}
                    quoi="vérifiées sans astuce"
                    ton={corpus.verifieesSansAstuce > 0 ? "var(--candy-lose)" : "var(--candy-win)"}
                  />
                </div>
              </section>

              <section>
                <h2 className="mb-1 text-xl font-black">Parties</h2>
                <p className="mb-3 text-xs text-muted-foreground">
                  Vrais comptes seulement : ni démonstration, ni parties fabriquées ici, ni réponses des bots.
                </p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Chiffre valeur={jeu.duels} quoi="duels créés" />
                  <Chiffre valeur={jeu.duelsTermines} quoi="terminés" />
                  <Chiffre valeur={jeu.playoffs} quoi="Playoffs" />
                  <Chiffre valeur={jeu.multi} quoi="parties à plusieurs" />
                  <Chiffre valeur={jeu.reponses} quoi="réponses des joueurs" />
                  <Chiffre
                    valeur={jeu.reponses ? `${Math.round((jeu.bonnesReponses / jeu.reponses) * 100)} %` : "—"}
                    quoi="de réussite"
                  />
                </div>
              </section>

              {/* La fouille sous les chiffres, et non dans son propre onglet :
                  on lit « douze vérifiées sans astuce », on veut les douze. Le
                  lien des thèmes, lui, ne mène plus ailleurs — il filtre la
                  table qui est juste en dessous. */}
              <section>
                <h2 className="mb-3 text-xl font-black">Thèmes</h2>
                {themes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun thème dans cette base.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {themes.map((t) => (
                      <li key={t.slug}>
                        <Link
                          href={`/debug?onglet=corpus&theme=${encodeURIComponent(t.slug)}`}
                          className="candy-panel flex items-baseline gap-2 px-3 py-1.5 text-xs hover:opacity-80"
                        >
                          <span className="font-bold">{t.name}</span>
                          <span className="tabular-nums text-muted-foreground">{t.count}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
              {trouvees && (
                <section>
                  <h2 className="mb-3 text-xl font-black">Les questions</h2>
                  <QuestionsTable
                    questions={trouvees.questions}
                    total={trouvees.total}
                    statut={statut}
                    theme={theme}
                    texte={texte}
                    page={page}
                    themes={themes}
                  />
                </section>
              )}
            </div>
          )}

          {onglet === "eprouver" && (
            <div className="flex flex-col gap-6">
              {/* Un outil à la fois, choisi dans l'adresse.
                  Les quatre montés ensemble faisaient une page entière à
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

              {outil === "partie" && (
                <PartieReglable
                  titre="Une partie fabriquée"
                  quoi="Sur de vraies questions, déjà jouée : pose le déroulé, puis ouvre son reveal — ou son écran de fin, sans le traverser."
                  libelleBouton="Ouvrir le reveal"
                  ouvrir={ouvrirRevealDeDebug}
                  libelleSecond="Ouvrir le récapitulatif"
                  ouvrirSecond={ouvrirRecapDeDebug}
                />
              )}
              {outil === "pieces" && <AnimationsPanel />}
              {outil === "playoffs" && <MatchSimulator />}
              {outil === "bareme" && <ScoreSimulator />}
            </div>
          )}

          {/* Le Banc : le profil du reveal, réglé en le regardant tourner.
              C'est la porte qu'on vient ouvrir. */}
          {onglet === "regler" && <Banc />}

          {onglet === "signalements" && <Signalements questions={signalees} vue={vueSignalements} />}

          {onglet === "systeme" && (
            <div className="flex flex-col gap-8">
              <section>
                <h2 className="mb-3 text-xl font-black">Derniers duels</h2>
                {duels.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun duel joué depuis ce compte.</p>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {duels.map((d) => (
                      <li key={d.id}>
                        <Link
                          href={`/duel/${d.id}`}
                          transitionTypes={[NAV_FORWARD]}
                          className="flex items-baseline justify-between rounded-lg px-3 py-2 text-sm hover:bg-card"
                        >
                          <span>contre {d.opponent ?? "?"}</span>
                          <span className="font-mono text-xs text-muted-foreground">
                            <DateLocale ms={d.createdAt.getTime()} options={{ dateStyle: "short", timeStyle: "medium" }} /> · {d.id.slice(0, 8)}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {/* Les erreurs d'abord : c'est la question qu'on se pose en
                  arrivant ici, et la seule dont la réponse peut être « oui,
                  hier soir, chez l'autre ». */}
              <section>
                <h2 className="mb-3 text-xl font-black">Erreurs remontées</h2>
                <JournalErreurs erreurs={erreurs} total={compteErreurs.total} />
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
