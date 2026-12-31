import type { Metadata } from "next";
import { DuelStage } from "@/components/quiz/duel-stage";
import { LANGUES, NOMS_DES_LANGUES } from "@/lib/i18n/langues";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { adresseEn, alternatesDe } from "@/lib/seo/public";
import { CHEMIN_DES_QUESTIONS } from "@/lib/seo/questions";
import { questionsPubliques } from "@/lib/seo/questions-publiques";

/** Toutes les questions publiques, en liens : la porte d'entrée des moteurs (lib/seo/questions.ts). */
export async function generateMetadata(): Promise<Metadata> {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  return { title: t.questionsPubliques.titre, description: t.questionsPubliques.description, alternates: alternatesDe(CHEMIN_DES_QUESTIONS, langue) };
}

export default async function QuestionsDuJeu() {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  const p = t.questionsPubliques;
  const questions = await questionsPubliques(langue);
  return (
    <>
      <DuelStage />
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 pb-12 pt-24 sm:px-10" data-clavier-lecture="">
        <header className="flex flex-col gap-4">
          <a href={adresseEn("/", langue)} className="w-fit text-sm font-bold text-muted-foreground underline">← {t.meta.titre}</a>
          <h1 className="candy-title text-5xl sm:text-6xl" style={{ color: "var(--candy-gold)" }}>{p.titre}</h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{p.intro}</p>
          <p className="flex flex-wrap gap-x-6 text-sm font-bold text-muted-foreground">
            <span>{p.compte(questions.length)}</span>
            {LANGUES.filter((l) => l !== langue).map((l) => (
              <a key={l} href={adresseEn(CHEMIN_DES_QUESTIONS, l)} hrefLang={l} lang={l} className="underline">{NOMS_DES_LANGUES[l]}</a>
            ))}
          </p>
        </header>
        <ul className="grid gap-3 md:grid-cols-2">
          {questions.map((q) => (
            <li key={q.id}>
              <a href={adresseEn(q.chemin, langue)} className="candy-panel block h-full px-5 py-3 font-bold leading-snug hover:underline">
                {q.question}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
