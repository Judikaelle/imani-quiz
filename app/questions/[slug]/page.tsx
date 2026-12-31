import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { ReponseDevoilee } from "@/components/questions/reponse-devoilee";
import { ExplicationSaillante } from "@/components/quiz/explication-saillante";
import { DuelStage } from "@/components/quiz/duel-stage";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { LANGUES, type Langue } from "@/lib/i18n/langues";
import { detacherLesSources } from "@/lib/quiz/explication";
import { adresseEn, ADRESSE_DU_SITE } from "@/lib/seo/public";
import { CHEMIN_DES_QUESTIONS, idDuSlug, slugDe } from "@/lib/seo/questions";
import { questionPublique, type QuestionPublique } from "@/lib/seo/questions-publiques";

/**
 * La page publique d'une question : l'énoncé et ses propositions, puis la
 * réponse repliée — expliquée, avec ce qui cloche dans chaque mauvaise
 * proposition, l'astuce, le dessin et les sources (lib/seo/questions.ts).
 */
type Props = { params: Promise<{ slug: string }> };

/** La question de l'adresse, dans la langue de la requête ; 404 si elle n'est pas publique. */
async function lire(slug: string): Promise<{ q: QuestionPublique; langue: Langue }> {
  const id = idDuSlug(slug);
  if (!id) notFound();
  const langue = await langueDeLaRequete();
  const q = await questionPublique(id, langue);
  if (!q) notFound();
  // Un énoncé retouché change l'adresse : l'ancienne mène à la nouvelle.
  if (slug !== slugDe(q.question, q.id)) permanentRedirect(adresseEn(q.chemin, langue));
  return { q, langue };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [{ q, langue }, t] = await Promise.all([lire(slug), traductions()]);
  const partout = await Promise.all(LANGUES.map((l) => (l === langue ? q : questionPublique(q.id, l))));
  const versions: Partial<Record<Langue, string>> = Object.fromEntries(LANGUES.flatMap((l, i) => (partout[i] ? [[l, adresseEn(partout[i].chemin, l)]] : [])));
  return {
    title: q.question,
    description: t.questionsPubliques.descriptionDeLaPage(q.question),
    alternates: { canonical: adresseEn(q.chemin, langue), languages: { ...versions, "x-default": versions.fr ?? versions[langue] } },
  };
}

/** Un ordre des propositions fixe pour une question, et où la bonne n'est pas toujours la première. */
function melangees(q: QuestionPublique): string[] {
  const poids = (s: string) => [...`${q.id}${s}`].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7);
  return [...q.choices].sort((a, b) => poids(a) - poids(b));
}

export default async function PageDeQuestion({ params }: Props) {
  const { slug } = await params;
  const [{ q, langue }, t] = await Promise.all([lire(slug), traductions()]);
  const p = t.questionsPubliques;
  const { texte, sources } = detacherLesSources(q.explanation);
  const mauvaises = q.choices.filter((c) => c !== q.answer);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Quiz",
    name: q.question,
    url: `${ADRESSE_DU_SITE}${adresseEn(q.chemin, langue)}`,
    inLanguage: langue,
    isPartOf: { "@type": "VideoGame", name: t.meta.titre, url: `${ADRESSE_DU_SITE}${adresseEn("/", langue)}` },
    hasPart: [
      {
        "@type": "Question",
        eduQuestionType: "Multiple choice",
        text: q.question,
        acceptedAnswer: { "@type": "Answer", text: q.answer },
        suggestedAnswer: mauvaises.map((m) => ({ "@type": "Answer", text: m })),
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <DuelStage />
      <article className="relative z-10 mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 pb-12 pt-24 sm:px-10" data-clavier-lecture="">
        <a href={adresseEn(CHEMIN_DES_QUESTIONS, langue)} className="w-fit text-sm font-bold text-muted-foreground underline">
          ← {p.toutes}
        </a>
        <h1 className="candy-title text-4xl leading-tight sm:text-5xl">{q.question}</h1>
        <ol className="grid gap-3 sm:grid-cols-2">
          {melangees(q).map((c) => (
            <li key={c} className="candy-panel px-5 py-4 text-lg font-bold">{c}</li>
          ))}
        </ol>

        <ReponseDevoilee resume={p.voirLaReponse} dessin={q.dessin} libelleDuDessin={p.dessin(q.answer)}>
          <section aria-label={p.bonneReponse} className="candy-card flex flex-col gap-3 p-6">
            <h2 className="text-sm font-black uppercase tracking-wide text-muted-foreground">{p.bonneReponse}</h2>
            <p className="text-2xl font-black" style={{ color: "var(--candy-win-texte)" }}>{q.answer}</p>
            <p className="leading-relaxed text-muted-foreground"><ExplicationSaillante texte={texte} /></p>
          </section>

          {q.choiceNotes && mauvaises.some((m) => q.choiceNotes?.[m]) && (
            <section className="flex flex-col gap-3">
              <h2 className="candy-title text-2xl">{p.pourquoiPas}</h2>
              <dl className="flex flex-col gap-3">
                {mauvaises.filter((m) => q.choiceNotes?.[m]).map((m) => (
                  <div key={m} className="candy-panel px-5 py-3">
                    <dt className="font-black">{m}</dt>
                    <dd className="leading-relaxed text-muted-foreground">{q.choiceNotes![m]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {q.mnemonic && (
            <section className="candy-panel flex flex-col gap-1 px-5 py-4">
              <h2 className="text-sm font-black uppercase tracking-wide" style={{ color: "var(--candy-gold)" }}>{p.astuce}</h2>
              <p className="text-lg font-bold">{q.mnemonic}</p>
            </section>
          )}

          {sources.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {p.sources}{" "}
              {sources.map((s, i) => (
                <span key={s.url}>
                  {i > 0 && " · "}
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-bold underline decoration-dotted underline-offset-4">{s.libelle}</a>
                </span>
              ))}
            </p>
          )}
        </ReponseDevoilee>

        <aside className="candy-card flex flex-col items-start gap-3 p-6">
          <h2 className="text-xl font-black">{p.jouerTitre}</h2>
          <p className="text-muted-foreground">{p.jouerTexte}</p>
          <a href="/login" className="candy-btn px-8 py-3 text-lg" style={{ background: "var(--candy-p1)", borderColor: "var(--candy-p1-deep)" }}>
            🎮 {p.jouer}
          </a>
        </aside>
      </article>
    </>
  );
}
