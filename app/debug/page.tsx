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
import { GamepadDiagnostic } from "@/components/quiz/gamepad-diagnostic";
import { DuelStage } from "@/components/quiz/duel-stage";
import { getSessionUsername } from "@/lib/auth/session";
import { VERSION } from "@/lib/changelog";
import { compterErreurs, listerErreurs } from "@/lib/erreurs/journal";
import { peutDebugger } from "@/lib/debug/acces";
import { chercherQuestions, STATUTS, type Statut } from "@/lib/debug/questions";
import { getCorpusStats, getJeuStats } from "@/lib/debug/stats";
import { playerName } from "@/lib/duel/display";
import { listDuelHistory } from "@/lib/duel/history";
import { NAV_FORWARD, navTransition } from "@/lib/nav/transition";
import { listQuizThemes } from "@/lib/quiz/queries";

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
/**
 * Le Banc d'abord : c'est l'onglet qu'on vient ouvrir, et les autres sont des
 * consultations. Il était au milieu de la rangée, entre le récapitulatif et
 * les animations, et il fallait le chercher à chaque fois.
 *
 * L'onglet par défaut, lui, est nommé explicitement plus bas et non déduit de
 * cette position : une réorganisation de la rangée ne doit pas changer l'écran
 * sur lequel on arrive.
 */
const ONGLETS = [
  { id: "banc", label: "Banc d'essai" },
  { id: "corpus", label: "Corpus" },
  { id: "questions", label: "Questions" },
  { id: "projecteur", label: "Projecteur" },
  { id: "recap", label: "Récapitulatif" },
  { id: "animations", label: "Animations" },
  { id: "playoffs", label: "Playoffs" },
  { id: "bareme", label: "Barème" },
  { id: "systeme", label: "Système" },
] as const;

type Onglet = (typeof ONGLETS)[number]["id"];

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
  searchParams: Promise<{ onglet?: string; statut?: string; theme?: string; q?: string; page?: string }>;
}) {
  const username = await getSessionUsername();
  if (!peutDebugger(username)) notFound();

  const params = await searchParams;
  const onglet = (ONGLETS.find((o) => o.id === params.onglet)?.id ?? "banc") as Onglet;
  const statut = (STATUTS.includes(params.statut as Statut) ? params.statut : "toutes") as Statut;
  const theme = params.theme || null;
  const texte = params.q?.trim() || null;
  const page = Math.max(1, Number(params.page) || 1);

  // Chaque onglet ne paie que ses propres requêtes : la fouille du corpus est
  // la plus lourde, et rien ne justifie de la lancer pour regarder une animation.
  // Le Banc est la porte d'entrée : c'est là qu'on passe ses soirées. Le
  // corpus reste à un clic, et ne paie ses trois requêtes que si on l'ouvre.
  const [corpus, jeu, themes] = await Promise.all([getCorpusStats(), getJeuStats(), listQuizThemes()]);
  const trouvees = onglet === "questions" ? await chercherQuestions(statut, theme, texte, page) : null;
  const duels = onglet === "systeme" ? (await listDuelHistory(username!)).slice(0, 8) : [];
  const erreurs = onglet === "systeme" ? await listerErreurs(40) : [];
  const compteErreurs = onglet === "systeme" ? await compterErreurs() : { total: 0, derniere: null };

  const lienOnglet = (id: Onglet) => `/debug${id === "banc" ? "" : `?onglet=${id}`}`;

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
            onglet === "banc" ? "flex h-dvh max-w-none flex-col overflow-hidden px-6 pb-4" : "max-w-6xl px-10 py-10"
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
                href={lienOnglet(o.id)}
                aria-current={onglet === o.id ? "page" : undefined}
                className="candy-btn px-5 py-2 text-sm"
                style={
                  onglet === o.id
                    ? { background: "var(--candy-magic)", borderColor: "var(--candy-p1-deep)", color: "#fff" }
                    : { background: "var(--card)", borderColor: "var(--border)" }
                }
              >
                {o.label}
              </Link>
            ))}
          </nav>

          {onglet === "corpus" && (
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
                <h2 className="mb-3 text-xl font-black">Parties</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Chiffre valeur={jeu.duels} quoi="duels créés" />
                  <Chiffre valeur={jeu.duelsTermines} quoi="terminés" />
                  <Chiffre valeur={jeu.reponses} quoi="réponses" />
                  <Chiffre
                    valeur={jeu.reponses ? `${Math.round((jeu.bonnesReponses / jeu.reponses) * 100)} %` : "—"}
                    quoi="de réussite"
                  />
                </div>
              </section>

              <section>
                <h2 className="mb-3 text-xl font-black">Thèmes</h2>
                {themes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun thème dans cette base.</p>
                ) : (
                  <ul className="flex flex-wrap gap-2">
                    {themes.map((t) => (
                      <li key={t.slug}>
                        <Link
                          href={`/debug?onglet=questions&theme=${encodeURIComponent(t.slug)}`}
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
            </div>
          )}

          {onglet === "questions" && trouvees && (
            <QuestionsTable
              questions={trouvees.questions}
              total={trouvees.total}
              statut={statut}
              theme={theme}
              texte={texte}
              page={page}
              themes={themes}
            />
          )}

          {onglet === "projecteur" && (
            <PartieReglable
              titre="Ouvrir un vrai projecteur"
              quoi="Fabrique une partie déjà jouée sur de vraies questions, et ouvre son reveal. Pour regarder une pièce isolée, voir l'onglet Animations."
              libelleBouton="Ouvrir le reveal"
              ouvrir={ouvrirRevealDeDebug}
            />
          )}

          {onglet === "recap" && (
            <PartieReglable
              titre="Ouvrir un récapitulatif"
              quoi="La même partie fabriquée, mais ouverte directement sur l'écran de fin — sans traverser le projecteur."
              libelleBouton="Ouvrir le récapitulatif"
              ouvrir={ouvrirRecapDeDebug}
            />
          )}

          {/* Le Banc règle le profil du projecteur — durées, stickers, macarons —
              en le regardant tourner. L'onglet Animations reste pour l'autre
              besoin : regarder une pièce du reveal, isolée. */}
          {onglet === "banc" && <Banc />}

          {onglet === "animations" && <AnimationsPanel />}

          {onglet === "playoffs" && <MatchSimulator />}

          {onglet === "bareme" && <ScoreSimulator />}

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
                            {d.createdAt.toLocaleString("fr-FR")} · {d.id.slice(0, 8)}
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
