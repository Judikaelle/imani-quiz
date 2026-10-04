import Link from "next/link";
import { jouerCetteQuestion } from "@/app/debug/actions";
import {
  nombreDePages,
  PAR_PAGE,
  type QuestionTrouvee,
  STATUT_LABELS,
  STATUTS,
  type Statut,
} from "@/lib/debug/questions";

/**
 * La fouille du corpus, rendue côté serveur.
 *
 * Les filtres passent par l'adresse plutôt que par un état de composant :
 * une recherche se partage alors d'un simple lien, se retrouve dans
 * l'historique, et survit à un rechargement. Le détail d'une question s'ouvre
 * avec <details>, qui ne demande pas une ligne de JavaScript et reste
 * atteignable au clavier comme à la manette.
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

function lien(base: Record<string, string | undefined>, sauf?: string) {
  const p = new URLSearchParams({ onglet: "questions" });
  for (const [k, v] of Object.entries(base)) if (v && k !== sauf) p.set(k, v);
  return `/debug?${p.toString()}`;
}

export function QuestionsTable({
  questions,
  total,
  statut,
  theme,
  texte,
  page,
  themes,
}: {
  questions: QuestionTrouvee[];
  total: number;
  statut: Statut;
  theme: string | null;
  texte: string | null;
  page: number;
  themes: { slug: string; name: string; count: number }[];
}) {
  const commun = { theme: theme ?? undefined, q: texte ?? undefined };
  const pages = nombreDePages(total);
  const puce = "candy-btn px-3 py-1.5 text-xs";
  const actif = { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" };
  const inactif = { background: "var(--card)", borderColor: "var(--border)" };

  return (
    <div className="flex flex-col gap-5">
      <form action="/debug" className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="onglet" value="questions" />
        {statut !== "toutes" && <input type="hidden" name="statut" value={statut} />}
        {theme && <input type="hidden" name="theme" value={theme} />}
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
          <Link href={lien(commun, "q")} className={puce} style={inactif}>
            effacer
          </Link>
        )}
      </form>

      <div className="flex flex-wrap gap-2">
        {STATUTS.map((s) => (
          <Link
            key={s}
            href={lien({ ...commun, statut: s === "toutes" ? undefined : s })}
            className={puce}
            style={statut === s ? actif : inactif}
          >
            {STATUT_LABELS[s]}
          </Link>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        <Link href={lien({ q: texte ?? undefined, statut: statut === "toutes" ? undefined : statut })} className={puce} style={theme ? inactif : actif}>
          tous les thèmes
        </Link>
        {themes.slice(0, 14).map((t) => (
          <Link
            key={t.slug}
            href={lien({ q: texte ?? undefined, statut: statut === "toutes" ? undefined : statut, theme: t.slug })}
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
      </p>

      <ul className="flex flex-col gap-2">
        {questions.map((q) => (
          <li key={q.id}>
            <details className="candy-panel px-4 py-3">
              <summary className="cursor-pointer list-none">
                <span className="mr-2 text-[0.65rem] font-black uppercase tracking-wider" style={{ color: ETAT_TON[q.factCheck] }}>
                  {ETAT_LABEL[q.factCheck]}
                </span>
                {!q.mnemonic && q.factCheck === "verified" && (
                  <span className="mr-2 text-[0.65rem] font-black uppercase tracking-wider" style={{ color: "var(--candy-lose)" }}>
                    sans astuce
                  </span>
                )}
                <span className="text-sm font-bold">{q.question}</span>
              </summary>

              <div className="mt-3 flex flex-col gap-2 text-sm">
                <p>
                  <span className="text-xs uppercase tracking-widest text-muted-foreground">Réponse</span>{" "}
                  <span className="font-black" style={{ color: "var(--candy-win)" }}>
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
                  <p className="text-xs" style={{ color: "var(--candy-lose)" }}>
                    Pas d&apos;astuce.
                  </p>
                )}
                {q.explanation && <p className="text-muted-foreground">{q.explanation}</p>}
                {q.factCheckNote && (
                  <p className="text-xs text-muted-foreground">Note de vérification : {q.factCheckNote}</p>
                )}
                <p className="font-mono text-[0.7rem] text-muted-foreground">
                  {q.documentTitle} · {q.themes ?? "sans thème"} · {q.mode} · {q.id}
                </p>

                {/* Le seul chemin qui montre une question rendue en jeu : sa
                    longueur dans la carte, ses propositions dans la grille,
                    son explication au corrigé — en Entraînement, hors des
                    statistiques. Attendre qu'elle tombe au tirage est hors de
                    question sur trois mille. */}
                <form action={jouerCetteQuestion.bind(null, q.id)}>
                  <button type="submit" className="candy-btn px-4 py-2 text-xs" style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)", color: "#fff" }}>
                    Jouer cette question
                  </button>
                </form>
              </div>
            </details>
          </li>
        ))}
      </ul>

      {pages > 1 && (
        <div className="flex items-center gap-2">
          {page > 1 && (
            <Link href={lien({ ...commun, statut: statut === "toutes" ? undefined : statut, page: String(page - 1) })} className={puce} style={inactif}>
              ‹ précédente
            </Link>
          )}
          {page < pages && (
            <Link href={lien({ ...commun, statut: statut === "toutes" ? undefined : statut, page: String(page + 1) })} className={puce} style={inactif}>
              suivante ›
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
