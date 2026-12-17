import { compterRetoursATraiter, listerRetours } from "@/lib/retours/retours";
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
import { Bloc, Coque, EnTete, Pastilles } from "@/components/debug/coque";
import { FicheDuJoueur } from "@/components/debug/fiche-du-joueur";
import { JoueursPanel } from "@/components/debug/joueurs";
import { JournalDuChantier } from "@/components/debug/journal-du-chantier";
import { TableauDeBord } from "@/components/debug/tableau-de-bord";
import { chargerLaSurveillance, versionDistante } from "@/lib/surveillance/donnees";
import { chargerLeDirect } from "@/lib/debug/direct";
import { chargerLActivite } from "@/lib/debug/activite";
import { chargerLeTunnel } from "@/lib/debug/arrivees";
import { chargerLeJoueur, pseudoDemande } from "@/lib/debug/joueur";
import { chargerLesJoueurs } from "@/lib/debug/joueurs";
import { periodeDemandee } from "@/lib/debug/periode";
import { chargerLesReponses } from "@/lib/debug/reponses";
import { composerLaFile } from "@/lib/debug/tableau";
import vercel from "@/vercel.json";
import { headers } from "next/headers";
import { HOTE_DE_PREPROD } from "@/lib/seo/public";
import { GamepadDiagnostic } from "@/components/quiz/gamepad-diagnostic";
import { getSessionUsername } from "@/lib/auth/session";
import { CHANGELOG } from "@/lib/changelog";
import { chargerLaRelecture } from "@/lib/corpus/relecture";
import { DESSIN_DU_CORPUS } from "@/lib/dessins/corpus";
import { compterErreurs, listerErreurs, pannesDuServeur } from "@/lib/erreurs/journal";
import { peutDebugger } from "@/lib/debug/acces";
import { lienDuContenu, ongletDemande, sectionDuContenu } from "@/lib/debug/onglets";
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
    <div className="rounded-[14px] border border-(--trait) bg-(--plan) px-4 py-3">
      <p className="text-2xl font-semibold tabular-nums" style={{ color: ton ?? "var(--texte)" }}>
        {valeur}
      </p>
      <p className="text-xs text-(--doux)">{quoi}</p>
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
    periode?: string;
    du?: string;
    au?: string;
    pseudo?: string;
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

  // Debug › Tableau de bord : la santé des bases, qui joue en ce moment, la
  // file — et, sur la période choisie dans l'adresse, la fréquentation, qui
  // revient, comment se passent les parties, les questions. La version de la
  // préproduction attend au plus deux secondes et demie, en même temps que le
  // reste.
  const maintenant = new Date();
  const periode = periodeDemandee(params, maintenant);
  const [surveillance, preprod, direct, activite, reponses, tunnel, signaleesDuJour, retoursDuJour] = tableauOuvert
    ? await Promise.all([
        chargerLaSurveillance(maintenant),
        versionDistante(`https://${HOTE_DE_PREPROD}/api/sante`),
        chargerLeDirect(maintenant),
        chargerLActivite(periode, maintenant),
        chargerLesReponses(periode),
        chargerLeTunnel(periode),
        listerQuestionsSignalees({ traitees: false }, 8),
        listerRetours(false, 8),
      ])
    : [null, null, null, null, null, null, [], []];
  const hote = (await headers()).get("host") ?? "tricky-quiz.vercel.app";
  const urlDeSante = `${hote.startsWith("localhost") || hote.startsWith("127.") ? "http" : "https"}://${hote}/api/sante`;

  // Debug › Contenu › Dessins : une requête, toutes les questions dessinées d'un coup.
  const revue = section === "dessins" ? await chargerLaRevueDesDessins() : null;

  // Debug › Joueurs : quatre lectures bornées, seulement ici.
  const joueurs = onglet === "joueurs" ? await chargerLesJoueurs() : null;

  // Debug › Joueurs › la fiche d'un pseudo : cinq lectures bornées, seulement ici.
  const pseudo = onglet === "joueur" ? pseudoDemande(params.pseudo) : null;
  const fiche = pseudo ? await chargerLeJoueur(pseudo, maintenant) : null;

  // « traitees » était la vue des signalements, « traites » celle des retours : les deux mènent aux traités.
  const vueBoite: VueDeLaBoite = params.vue === "traites" || params.vue === "traitees" ? "traites" : params.vue === "a-relire" ? "a-relire" : "a-traiter";
  const boiteOuverte = onglet === "boite";
  const [signalees, retours, aRelire, compteARelire, aTraiter, retoursATraiter, pannes] = await Promise.all([
    boiteOuverte && vueBoite !== "a-relire" ? listerQuestionsSignalees({ traitees: vueBoite === "traites" }) : [],
    boiteOuverte && vueBoite !== "a-relire" ? listerRetours(vueBoite === "traites") : [],
    // Les « à relire » de Hyphe : sa relecture automatique, pas des joueurs.
    boiteOuverte && vueBoite === "a-relire" ? chercherQuestions("signalees", null, null, page) : null,
    boiteOuverte ? compterARelire() : 0,
    // Les comptes, eux, partent sur tous les onglets : ce sont les pastilles
    // du menu qui disent qu'il y a quelque chose à lire, ou qui a cassé,
    // sans avoir à venir voir.
    compterQuestionsATraiter(),
    compterRetoursATraiter(),
    pannesDuServeur(maintenant),
  ]);

  // L'autre environnement s'ouvre sur la même vue : l'adresse garde ses paramètres.
  const requete = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => typeof e[1] === "string")).toString();
  const coque = {
    actif: onglet === "contenu" ? (section === "corpus" ? "questions" : "astuces") : onglet === "joueur" ? "joueurs" : onglet,
    hote,
    chemin: `/debug${requete ? `?${requete}` : ""}`,
    aTraiter: aTraiter + retoursATraiter,
    pannes: pannes.n,
    username: username!,
  } as const;

  return (
    <Coque {...coque}>
      <ViewTransition {...navTransition}>
        <div>
          {surveillance && direct && activite && reponses && tunnel && (
            <TableauDeBord
              surveillance={surveillance}
              direct={direct}
              preprod={preprod}
              file={composerLaFile(signaleesDuJour, retoursDuJour, maintenant)}
              aTraiter={{ signalements: aTraiter, retours: retoursATraiter }}
              pannes={pannes}
              periode={periode}
              activite={activite}
              reponses={reponses}
              tunnel={tunnel}
              purge={{ cron: vercel.crons.find((c) => c.path === "/api/conservation")?.schedule ?? "?", branchee: Boolean(process.env.CRON_SECRET) }}
              url={urlDeSante}
              livraison={{
                version: CHANGELOG[0].version,
                date: CHANGELOG[0].date,
                heure: CHANGELOG[0].heure,
                pousseur: CHANGELOG[0].pousseur,
                // Posé par Vercel quand ses variables système sont exposées ; absent en local.
                commit: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
              }}
              maintenant={maintenant}
            />
          )}

          {onglet === "boite" && (
            <BoiteDeReception
              vue={vueBoite}
              file={composerLaFile(signalees, retours, maintenant)}
              aTraiter={{ signalements: aTraiter, retours: retoursATraiter }}
              aRelire={aRelire && { ...aRelire, pages: nombreDePages(aRelire.total) }}
              compteARelire={compteARelire}
              page={page}
            />
          )}

          {onglet === "erreurs" && (
            <>
              <EnTete titre="Erreurs">
                Ce que le serveur et les navigateurs ont remonté. L&apos;écran « Ça a cassé » affiche une « réf. » : c&apos;est l&apos;empreinte de
                la ligne correspondante, dans son détail.
              </EnTete>
              <JournalErreurs erreurs={erreurs} total={compteErreurs.total} />
            </>
          )}

          {joueurs && <JoueursPanel {...joueurs} />}

          {onglet === "joueur" && <FicheDuJoueur fiche={fiche} maintenant={maintenant} />}

          {corpus && <EnTete titre="Questions">Le corpus, ce qu&apos;il reste à faire, et chaque question — à chercher, retoucher ou jouer.</EnTete>}
          {corpus && (
            <div className="flex flex-col gap-8">
              <section>
                <h2 className="mb-3 text-[15px] font-semibold">Corpus</h2>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  <Chiffre valeur={corpus.questions} quoi="questions" />
                  <Chiffre valeur={corpus.verifiees} quoi="vérifiées" ton="var(--vert)" />
                  <Chiffre valeur={corpus.avecNiveau} quoi="avec niveau" ton="var(--violet)" />
                  <Chiffre valeur={corpus.avecAstuce} quoi="avec astuce" ton="var(--or)" />
                  <Chiffre valeur={corpus.avecExplication} quoi="avec explication" />
                  {/* Sans couleur d'alerte : une astuce vide est voulue quand il
                      n'existe pas de vraie astuce (passe du 10 octobre 2026). */}
                  <Chiffre valeur={corpus.verifieesSansAstuce} quoi="vérifiées sans astuce" />
                </div>
              </section>

              {avancee && <ProgressionDuCorpus progression={avancee} reste={reste} />}

              {trouvees && (
                <section>
                  <h2 className="mb-3 text-[15px] font-semibold">Les questions</h2>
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

          {(relecture || revue) && (
            <>
              <EnTete titre="Astuces et dessins">
                Les lots d&apos;astuces écrits hors du jeu, relus avant d&apos;être appliqués, et chaque question dessinée avec son dessin qui se joue.
              </EnTete>
              <Pastilles
                label="Vues du contenu"
                items={[
                  { href: lienDuContenu("astuces"), label: "Astuces", actif: section === "astuces" },
                  { href: lienDuContenu("dessins"), label: "Dessins", actif: section === "dessins" },
                ]}
              />
              {relecture && <AstucesDeLot {...relecture} />}
              {revue && <RevueDesDessins {...revue} />}
            </>
          )}

          {onglet === "journal" && (
            <>
              <EnTete titre="Journal">Le journal des livraisons en entier, coulisses comprises — ce que l&apos;écran Nouveautés tait aux joueurs.</EnTete>
              <JournalDuChantier journal={CHANGELOG} />
            </>
          )}

          {onglet === "outils" && (
            <div className="flex flex-col gap-3.5">
              <EnTete titre="Outils">Les vrais composants et les vrais calculs du jeu, à la demande. Rien n&apos;est simulé.</EnTete>
              {/* Le vrai projecteur du Multijoueur sur une partie fabriquée,
                  à régler et rembobiner (2 décembre 2026). Il vivait dans
                  « Éprouver », retiré le 4 décembre. */}
              <Bloc titre="Le reveal de l’Arène">
                <div className="p-[18px]">
                  <BancDeLArene moi={username ?? "toi"} />
                </div>
              </Bloc>

              {/* Le brouilleur : on a écrit un sondage qui ralentit et une
                  bande qui prévient sans jamais pouvoir les regarder
                  autrement qu'en coupant vraiment le Wi-Fi. */}
              <Bloc titre="Réseau" nb="retarder, perdre ou couper les appels au serveur, pour voir comment le jeu s’en sort">
                <div className="p-[18px]">
                  <ReseauPanel />
                </div>
              </Bloc>

              <Bloc titre="Manette">
                <div className="p-[18px]">
                  <GamepadDiagnostic />
                </div>
              </Bloc>

              <AutocollantAEprouver />
            </div>
          )}
        </div>
      </ViewTransition>
    </Coque>
  );
}
