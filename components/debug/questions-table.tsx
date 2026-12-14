import Link from "next/link";
import { jouerCetteQuestion, verifierALaMainAction } from "@/app/debug/actions";
import { ApercuDuDessin } from "@/components/debug/apercu-du-dessin";
import { RetoucheQuestion } from "@/components/debug/retouche-question";
import { dessinDe } from "@/lib/dessins/par-question";
import { DateLocale } from "@/components/ui/date-locale";
import {
  CATEGORIE_LABELS,
  type CategorieDeDoute,
  doutesDe,
  FILTRE_DE_DOUTE_LABELS,
  FILTRES_DE_DOUTE,
  type FiltreDeDoute,
  placeDansSonLot,
  questionsEnDoute,
} from "@/lib/debug/doutes";
import { LOTS } from "@/lib/debug/lots";
import { lienDuContenu } from "@/lib/debug/onglets";
import { type Etape, ETAPE_LABELS } from "@/lib/debug/progression";
import {
  FILTRES_DE_NIVEAU,
  type FiltreDeNiveau,
  nombreDePages,
  ORIGINE_LABELS,
  ORIGINES,
  type Origine,
  PAR_PAGE,
  type QuestionTrouvee,
  STATUT_LABELS,
  STATUTS,
  type Statut,
} from "@/lib/debug/questions";
import type { RetoucheResumee } from "@/lib/debug/retouche";
import { type EtatQuestion, estVerifieeALaMain, NIVEAU_LABELS, versionDe } from "@/lib/debug/retouche-regles";
import { playerName } from "@/lib/duel/display";

/**
 * La fouille du corpus, rendue côté serveur.
 *
 * Les filtres passent par l'adresse plutôt que par un état de composant :
 * une recherche se partage alors d'un simple lien, se retrouve dans
 * l'historique, et survit à un rechargement. Le détail d'une question s'ouvre
 * avec <details>, qui ne demande pas une ligne de JavaScript et reste
 * atteignable au clavier comme à la manette.
 *
 * Depuis le 5 octobre 2026, une question s'y retouche aussi — voir
 * RetoucheQuestion — et les lots de vérification s'y retrouvent entiers.
 */
const ETAT_TON: Record<QuestionTrouvee["factCheck"], string> = {
  verified: "var(--candy-win)",
  flagged: "var(--candy-lose)",
  unverified: "var(--muted-foreground)",
};

const ETAT_LABEL: Record<QuestionTrouvee["factCheck"], string> = {
  verified: "vérifiée",
  flagged: "signalée",
  unverified: "à vérifier",
};

const NIVEAU_FILTRE_LABEL: Record<FiltreDeNiveau, string> = { ...NIVEAU_LABELS, avec: "Avec niveau", sans: "Sans niveau" };

/** Les teintes profondes : en petites capitales, les claires ne se lisent pas. */
const DOUTE_TON: Record<CategorieDeDoute, string> = {
  "a-trancher": "var(--candy-p2-deep)",
  date: "var(--candy-p1-deep)",
};

/** La passe qui a vérifié la question, quand on la connaît : son lot, ou Wikidata. */
function origineDe(q: QuestionTrouvee): string | null {
  const lot = LOTS.find((l) => l.questions.includes(q.id));
  if (lot) return lot.label;
  return q.factCheckNote?.startsWith("Générée depuis l'entité Wikidata") ? "Wikidata" : null;
}

function lien(base: Record<string, string | undefined>, sauf?: string) {
  // Le nom de l'onglet, et non l'ancien « corpus » : il y mène encore,
  // mais une adresse partagée depuis un filtre doit dire où elle ouvre.
  const p = new URLSearchParams({ onglet: "contenu" });
  for (const [k, v] of Object.entries(base)) if (v && k !== sauf) p.set(k, v);
  return `/debug?${p.toString()}`;
}

/** Ce que le formulaire de retouche relit d'une fiche — les mêmes noms que le schéma. */
function etatDe(q: QuestionTrouvee): EtatQuestion {
  return {
    mode: q.mode,
    question: q.question,
    answer: q.answer,
    choices: q.choices,
    choiceNotes: q.choiceNotes,
    acceptedAnswers: q.acceptedAnswers,
    explanation: q.explanation,
    mnemonic: q.mnemonic,
    difficulty: q.difficulty,
    variantes: q.variantes,
  };
}

export function QuestionsTable({
  questions,
  total,
  statut,
  theme,
  texte,
  niveau,
  lot,
  doute,
  origine,
  dessin,
  reste,
  page,
  themes,
  retouches,
}: {
  questions: QuestionTrouvee[];
  total: number;
  statut: Statut;
  theme: string | null;
  texte: string | null;
  niveau: FiltreDeNiveau | null;
  lot: string | null;
  doute: FiltreDeDoute | null;
  origine: Origine | null;
  /** « avec » : les seules questions du corpus qui ont un dessin. */
  dessin: "avec" | null;
  /** L'étape à qui ces questions manquent (lib/debug/progression.ts), choisie dans la progression. */
  reste: Etape | null;
  page: number;
  themes: { slug: string; name: string; count: number }[];
  retouches: Map<string, RetoucheResumee[]>;
}) {
  // Tous les filtres, tels qu'ils sont : chaque lien n'en change qu'un.
  const filtres = {
    statut: statut === "toutes" ? undefined : statut,
    theme: theme ?? undefined,
    q: texte ?? undefined,
    niveau: niveau ?? undefined,
    lot: lot ?? undefined,
    doute: doute ?? undefined,
    origine: origine ?? undefined,
    dessin: dessin ?? undefined,
    reste: reste ?? undefined,
  };
  const pages = nombreDePages(total);
  const puce = "candy-btn px-3 py-1.5 text-xs";
  const actif = { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" };
  const inactif = { background: "var(--card)", borderColor: "var(--border)" };

  return (
    <div className="flex flex-col gap-5">
      <form action="/debug" className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="onglet" value="contenu" />
        {filtres.statut && <input type="hidden" name="statut" value={filtres.statut} />}
        {filtres.theme && <input type="hidden" name="theme" value={filtres.theme} />}
        {filtres.niveau && <input type="hidden" name="niveau" value={filtres.niveau} />}
        {filtres.lot && <input type="hidden" name="lot" value={filtres.lot} />}
        {filtres.doute && <input type="hidden" name="doute" value={filtres.doute} />}
        {filtres.origine && <input type="hidden" name="origine" value={filtres.origine} />}
        {filtres.dessin && <input type="hidden" name="dessin" value={filtres.dessin} />}
        {filtres.reste && <input type="hidden" name="reste" value={filtres.reste} />}
        <input
          name="q"
          defaultValue={texte ?? ""}
          placeholder="Chercher dans l'énoncé ou la réponse"
          className="min-w-64 flex-1 rounded-xl border-[3px] border-border bg-card px-4 py-2 text-sm"
        />
        <button type="submit" className="candy-btn px-4 py-2 text-sm" style={actif}>
          Chercher
        </button>
        {texte && (
          <Link href={lien(filtres, "q")} className={puce} style={inactif}>
            effacer
          </Link>
        )}
      </form>

      <div className="flex flex-wrap gap-2">
        {/* « Signalées » n'est plus ici : ce sont les « à relire » de la
            relecture automatique de Hyphe, qui se lisent dans la Boîte
            de réception, à côté des signalements des joueurs. */}
        {STATUTS.filter((s) => s !== "signalees").map((s) => (
          <Link
            key={s}
            href={lien({ ...filtres, statut: s === "toutes" ? undefined : s })}
            className={puce}
            style={statut === s ? actif : inactif}
          >
            {STATUT_LABELS[s]}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-muted-foreground">Niveau</span>
        <Link href={lien(filtres, "niveau")} className={puce} style={niveau ? inactif : actif}>
          tous
        </Link>
        {FILTRES_DE_NIVEAU.map((n) => (
          <Link key={n} href={lien({ ...filtres, niveau: n })} className={puce} style={niveau === n ? actif : inactif}>
            {NIVEAU_FILTRE_LABEL[n]}
          </Link>
        ))}
        <span className="ml-4 mr-1 text-xs text-muted-foreground">Lot vérifié</span>
        <Link href={lien(filtres, "lot")} className={puce} style={lot ? inactif : actif}>
          tous
        </Link>
        {LOTS.map((l) => (
          <Link
            key={l.id}
            href={lien({ ...filtres, lot: l.id })}
            className={puce}
            style={lot === l.id ? actif : inactif}
            title={`${l.questions.length} questions, écrites le ${l.date}`}
          >
            {l.label}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-muted-foreground">Origine de la vérification</span>
        <Link href={lien(filtres, "origine")} className={puce} style={origine ? inactif : actif}>
          toutes
        </Link>
        {ORIGINES.map((o) => (
          <Link key={o} href={lien({ ...filtres, origine: o })} className={puce} style={origine === o ? actif : inactif}>
            {ORIGINE_LABELS[o]}
          </Link>
        ))}
      </div>

      {/* Ce que les lots laissent ouvert : une décision à prendre, ou un fait
          qui vieillira (lib/debug/doutes.ts). Le compte est celui de la liste,
          sans les autres filtres. */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-muted-foreground">Après vérification</span>
        <Link href={lien(filtres, "doute")} className={puce} style={doute ? inactif : actif}>
          toutes
        </Link>
        {FILTRES_DE_DOUTE.map((f) => (
          <Link key={f} href={lien({ ...filtres, doute: f })} className={puce} style={doute === f ? actif : inactif}>
            {FILTRE_DE_DOUTE_LABELS[f]} · {questionsEnDoute(f).length}
          </Link>
        ))}
      </div>

      {/* Les questions du corpus qui montrent un dessin en Battle Royale
          (lib/dessins/corpus.ts) : pour les regarder toutes, sans attendre
          qu'elles tombent en partie. */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-muted-foreground">Dessin</span>
        <Link href={lien(filtres, "dessin")} className={puce} style={dessin ? inactif : actif}>
          toutes
        </Link>
        <Link href={lien({ ...filtres, dessin: "avec" })} className={puce} style={dessin ? actif : inactif}>
          avec un dessin
        </Link>
        {/* Les mêmes, et celles qui n'ont pas encore leur question en base,
            sur une seule page où chaque dessin se joue seul. */}
        <Link href={lienDuContenu("dessins")} className="ml-2 text-xs font-bold underline" style={{ color: "var(--candy-magic)" }}>
          tous en revue, dessins joués ›
        </Link>
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Link href={lien(filtres, "theme")} className={puce} style={theme ? inactif : actif}>
          tous les thèmes
        </Link>
        {themes.map((t) => (
          <Link
            key={t.slug}
            href={lien({ ...filtres, theme: t.slug })}
            className={puce}
            style={theme === t.slug ? actif : inactif}
            title={`${t.count} questions`}
          >
            {t.name}
          </Link>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">
        {total} question{total > 1 ? "s" : ""}
        {total > PAR_PAGE ? ` · page ${page} sur ${pages}` : ""}
        {reste && (
          <>
            {" · "}
            <span className="font-bold text-foreground">il leur manque : {ETAPE_LABELS[reste].toLowerCase()}</span>{" "}
            <Link href={lien(filtres, "reste")} className="underline">
              effacer
            </Link>
          </>
        )}
      </p>

      <ul className="flex flex-col gap-2">
        {questions.map((q) => {
          const etat = etatDe(q);
          const sesRetouches = retouches.get(q.id) ?? [];
          const sesDoutes = doutesDe(q.id);
          const place = sesDoutes.length > 0 ? placeDansSonLot(q.id) : null;
          const sonDessin = dessinDe(q.id, q.question);
          return (
            <li key={q.id}>
              <details className="candy-panel px-4 py-3">
                <summary className="cursor-pointer list-none">
                  <span className="mr-2 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider" style={{ color: ETAT_TON[q.factCheck] }}>
                    {ETAT_LABEL[q.factCheck]}
                  </span>
                  {q.difficulty && (
                    <span className="mr-2 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider" style={{ color: "var(--candy-magic)" }}>
                      {NIVEAU_LABELS[q.difficulty]}
                    </span>
                  )}
                  {estVerifieeALaMain(q.factCheckNote) && (
                    <span
                      className="mr-2 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider"
                      style={{ color: "var(--candy-win-texte)" }}
                      data-a-la-main=""
                    >
                      ✋ à la main
                    </span>
                  )}
                  {origineDe(q) && (
                    <span className="mr-2 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider text-muted-foreground">
                      {origineDe(q)}
                    </span>
                  )}
                  {/* Neutre, et non plus rouge : depuis la passe du 10 octobre 2026,
                      une question vérifiée sans astuce est un choix — il
                      n'existait pas de vraie astuce mnémotechnique — et non
                      un manque. */}
                  {sonDessin && (
                    <span
                      className="mr-2 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider"
                      style={{ color: "var(--candy-magic)" }}
                      data-a-un-dessin=""
                    >
                      🖍 dessin
                    </span>
                  )}
                  {!q.mnemonic && q.factCheck === "verified" && (
                    <span className="mr-2 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider text-muted-foreground">
                      sans astuce
                    </span>
                  )}
                  {sesDoutes.map((d) => (
                    <span
                      key={d.categorie}
                      className="mr-2 text-[calc(0.65rem*var(--echelle-texte,1))] font-black uppercase tracking-wider"
                      style={{ color: DOUTE_TON[d.categorie] }}
                    >
                      {CATEGORIE_LABELS[d.categorie]}
                    </span>
                  ))}
                  <span className="text-sm font-bold">{q.question}</span>
                </summary>

                <div className="mt-3 flex flex-col gap-2 text-sm">
                  {/* Le doute en tête : c'est pour lui qu'on a ouvert la fiche. */}
                  {sesDoutes.length > 0 && (
                    <div
                      className="rounded-xl border-[3px] px-4 py-2 text-xs"
                      style={{ borderColor: DOUTE_TON[sesDoutes[0].categorie] }}
                    >
                      <p className="font-black">
                        Pas sûre après vérification{place ? ` · ${place.lot}, n° ${place.n} du rapport` : ""}
                      </p>
                      <ul className="mt-1 flex flex-col gap-1">
                        {sesDoutes.map((d) => (
                          <li key={d.categorie}>
                            <span className="font-black uppercase tracking-wider" style={{ color: DOUTE_TON[d.categorie] }}>
                              {CATEGORIE_LABELS[d.categorie]}
                            </span>{" "}
                            — {d.motif}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <p>
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">Réponse</span>{" "}
                    <span className="font-black" style={{ color: "var(--candy-win-texte)" }}>
                      {q.answer}
                    </span>
                  </p>
                  {q.choices && (
                    <p className="text-muted-foreground">
                      {q.choices.map((c) => (
                        <span key={c} className="mr-3">
                          {c === q.answer ? "✔" : "·"} {c}
                          {q.choiceNotes?.[c] ? ` — ${q.choiceNotes[c]}` : ""}
                        </span>
                      ))}
                    </p>
                  )}
                  {q.mnemonic ? (
                    <p
                      className="rounded-xl border-[3px] px-4 py-2 font-bold"
                      style={{ borderColor: "var(--candy-gold)", background: "color-mix(in srgb, var(--candy-gold) 10%, transparent)" }}
                    >
                      💡 {q.mnemonic}
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">Pas d&apos;astuce.</p>
                  )}
                  {/* Les paragraphes de l'explication, et l'adresse de sa source coupée
                      au bord de la carte plutôt que de déborder. */}
                  {q.explanation && <p className="whitespace-pre-line break-words text-muted-foreground">{q.explanation}</p>}
                  {q.variantes && q.variantes.length > 0 && (
                    <p className="text-xs text-muted-foreground">Variantes de l&apos;énoncé : {q.variantes.join(" · ")}</p>
                  )}
                  {q.factCheckNote && (
                    <p className="whitespace-pre-line break-words text-xs text-muted-foreground">Note de vérification : {q.factCheckNote}</p>
                  )}
                  <p className="font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
                    {q.documentTitle} · {q.themes ?? "sans thème"} · {q.mode} · {q.id}
                  </p>
                  {sesRetouches.length > 0 && (
                    <ul className="flex flex-col gap-0.5 text-xs text-muted-foreground">
                      {sesRetouches.map((r, i) => (
                        <li key={`${r.createdAt.getTime()}-${i}`}>
                          Retouche de {playerName(r.username)},{" "}
                          <DateLocale ms={r.createdAt.getTime()} options={{ dateStyle: "short", timeStyle: "short" }} /> :{" "}
                          {r.quoi.join(", ")}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="flex flex-wrap items-start gap-3">
                    {/* Le seul chemin qui montre une question rendue en jeu : sa
                        longueur dans la carte, ses propositions dans la grille,
                        son explication au corrigé — en Entraînement, hors des
                        statistiques. Attendre qu'elle tombe au tirage est hors de
                        question sur trois mille. */}
                    <form action={jouerCetteQuestion.bind(null, q.id)}>
                      <button
                        type="submit"
                        className="candy-btn px-4 py-2 text-xs"
                        style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)", color: "#fff" }}
                      >
                        Jouer cette question
                      </button>
                    </form>
                    {/* Un humain l'a relue, et elle est juste : elle passe
                        « vérifiée », et sa note dit qui et quand. Enregistrer
                        une retouche fait la même chose. */}
                    <form action={verifierALaMainAction.bind(null, q.id)}>
                      <button
                        type="submit"
                        className="candy-btn px-4 py-2 text-xs"
                        style={{ background: "var(--card)", borderColor: "var(--candy-win-deep)" }}
                      >
                        {estVerifieeALaMain(q.factCheckNote) ? "Vérifiée à la main — redire aujourd'hui" : "Vérifiée à la main"}
                      </button>
                    </form>
                  </div>
                  {sonDessin && <ApercuDuDessin nom={sonDessin} />}
                  <RetoucheQuestion id={q.id} version={versionDe(etat)} etat={etat} />
                </div>
              </details>
            </li>
          );
        })}
      </ul>

      {pages > 1 && (
        <div className="flex items-center gap-2">
          {page > 1 && (
            <Link href={lien({ ...filtres, page: String(page - 1) })} className={puce} style={inactif}>
              ‹ précédente
            </Link>
          )}
          {page < pages && (
            <Link href={lien({ ...filtres, page: String(page + 1) })} className={puce} style={inactif}>
              suivante ›
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
