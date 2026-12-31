import { enTexte } from "@/lib/apparence";
import type { Bilan } from "@/lib/duel/bilan";
import { type Dictionnaire, fr } from "@/lib/i18n/fr";
import { LOCALE_INTL, type Langue } from "@/lib/i18n/langues";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { CONFIDENCE_BY_VALUE } from "@/lib/quiz/confidence";
import { themeIcon } from "@/lib/quiz/theme-icons";

/**
 * Les trois panneaux que la page de statistiques n'avait pas.
 *
 * Elle comptait des parties ; le barème, lui, pèse six choses par question. Ce
 * qui suit montre ces six choses, et surtout les croise — la calibration par
 * matière et le rendement par matière disent l'un et l'autre ce qu'aucun
 * chiffre global ne dira.
 */

/** Les décimales à la façon de la langue : « 1,5 » en français et en espagnol, « 1.5 » en anglais. */
const nombre = (n: number, decimales = 1, langue: Langue = "fr") =>
  new Intl.NumberFormat(LOCALE_INTL[langue], { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(n);
const signe = (n: number, decimales = 1, langue: Langue = "fr") =>
  `${n >= 0 ? "+" : "−"}${nombre(Math.abs(n), decimales, langue)}`;

export function nomDeMatiere(theme: string, noms: Map<string, string>, t: Dictionnaire = fr): string {
  if (theme === "culture-generale") return t.bilan.toutesMatieres;
  if (theme === "plusieurs") return t.bilan.plusieursMatieres;
  return noms.get(theme) ?? theme;
}

/** Le chiffre de tête : ce que rapporte une question, et si ça monte. */
export async function Rendement({ bilan }: { bilan: Bilan }) {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  const ecart = bilan.tendance ? bilan.tendance.recentes - bilan.tendance.avant : null;

  return (
    <div className="candy-card p-7">
      <p className="mb-2 text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.3em] text-muted-foreground">
        {t.bilan.pointsParQuestion}
      </p>
      <p className="text-6xl font-black tabular-nums" style={{ color: "var(--candy-gold)" }}>
        {nombre(bilan.parQuestion, 1, langue)}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">{t.bilan.surQuestions(bilan.questions)}</p>
      {/* La tendance demande deux fenêtres pleines : deux parties contre vingt
          ne se comparent pas, et un chiffre qui ment est pire que pas de
          chiffre. */}
      {ecart !== null && (
        <p className="mt-4 text-sm font-black" style={{ color: ecart >= 0 ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
          {signe(ecart, 2, langue)} {t.bilan.tendance}
          <span className="ml-2 font-medium text-muted-foreground">{t.bilan.tendanceContre}</span>
        </p>
      )}
    </div>
  );
}

/** D'où viennent les points, terme à terme — le retour direct sur le barème. */
export async function Ventilation({ bilan }: { bilan: Bilan }) {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  const nom = t.bilan.ventilation;
  const v = bilan.ventilation;
  const lignes = [
    { cle: "base", nom: nom.base, valeur: v.base, ton: "var(--foreground)" },
    { cle: "bonneReponse", nom: nom.bonnesReponses, valeur: v.bonneReponse, ton: "var(--candy-win)" },
    { cle: "annonce", nom: nom.annonces, valeur: v.annonce, ton: v.annonce >= 0 ? "var(--candy-win)" : "var(--candy-lose)" },
    { cle: "vitesse", nom: nom.vitesse, valeur: v.vitesse, ton: "var(--candy-p1)" },
    { cle: "serie", nom: nom.series, valeur: v.serie, ton: "var(--candy-gold)" },
    { cle: "saignee", nom: nom.tempsPerdu, valeur: -v.saignee, ton: "var(--candy-lose)" },
  ];
  const echelle = Math.max(1, ...lignes.map((l) => Math.abs(l.valeur)));

  return (
    <div className="candy-card p-7">
      <h2 className="mb-1 text-lg font-black">{nom.titre}</h2>
      <p className="mb-5 text-xs text-muted-foreground">{nom.intro}</p>
      <dl className="flex flex-col gap-2.5">
        {lignes.map((l) => (
          <div key={l.cle} className="flex items-center gap-3 text-sm">
            <dt className="w-32 shrink-0 text-muted-foreground">{l.nom}</dt>
            <dd className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className="h-2.5 rounded-full"
                style={{ width: `${(Math.abs(l.valeur) / echelle) * 100}%`, background: l.ton, minWidth: "2px" }}
              />
              <span className="shrink-0 font-black tabular-nums" style={{ color: enTexte(l.ton) }}>
                {signe(l.valeur, 0, langue)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 border-t-2 border-border pt-3 text-sm">
        <span className="text-muted-foreground">{nom.total} </span>
        <span className="text-xl font-black tabular-nums">{v.total}</span>
      </p>
    </div>
  );
}

/** Ce que chaque matière rapporte — par question, seule mesure comparable. */
export async function ParMatiere({ bilan, noms }: { bilan: Bilan; noms: Map<string, string> }) {
  if (bilan.matieres.length === 0) return null;
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  const p = t.bilan.parMatiere;
  const pire = [...bilan.matieres].filter((m) => m.questions >= 5).sort((a, b) => a.parQuestion - b.parQuestion)[0];

  return (
    <div className="candy-card p-7">
      <h2 className="mb-1 text-lg font-black">{p.titre}</h2>
      <p className="mb-5 text-xs text-muted-foreground">{p.intro}</p>
      <ul className="flex flex-col gap-1">
        {bilan.matieres.map((m) => (
          <li key={m.theme} className="flex items-baseline gap-3 rounded-lg px-2 py-1.5 text-sm">
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span aria-hidden="true">{m.theme === "culture-generale" || m.theme === "plusieurs" ? "🎲" : themeIcon(m.theme)}</span>
              <span className="truncate">{nomDeMatiere(m.theme, noms, t)}</span>
            </span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {m.justes}/{m.questions}
            </span>
            <span className="w-14 shrink-0 text-right font-black tabular-nums">{nombre(m.parQuestion, 1, langue)}</span>
          </li>
        ))}
      </ul>
      {pire && (
        <p className="mt-4 text-xs text-muted-foreground">
          {p.laPlusCouteuse} <span className="font-black">{nomDeMatiere(pire.theme, noms, t)}</span>
          {p.aLaQuestion(nombre(pire.parQuestion, 1, langue), Math.abs(Math.round(pire.parQuestion * 10) / 10))}
          {pire.annonce < 0 && p.annoncesPerdent(Math.abs(pire.annonce))}
        </p>
      )}
    </div>
  );
}

/** La calibration, matière par matière : où l'on s'avance trop, où l'on se sous-estime. */
export async function CalibrationParMatiere({ bilan, noms }: { bilan: Bilan; noms: Map<string, string> }) {
  if (bilan.calibration.length === 0) return null;
  const t = await traductions();
  const k = t.bilan.calibration;

  return (
    <div className="candy-card p-7">
      <h2 className="mb-1 text-lg font-black">{k.titre}</h2>
      <p className="mb-5 text-xs text-muted-foreground">{k.intro}</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[26rem] text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th className="pb-2 text-left font-normal">{k.matiere}</th>
              {bilan.calibration[0].niveaux.length > 0 &&
                Object.values(CONFIDENCE_BY_VALUE).map((c) => (
                  <th key={c.value} className="pb-2 text-center font-normal" title={t.commun.certitudes[c.value]}>
                    {c.emoji}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {bilan.calibration.map((c) => (
              <tr key={c.theme} className="border-t-2 border-border">
                <td className="py-2 pr-3">{nomDeMatiere(c.theme, noms, t)}</td>
                {Object.values(CONFIDENCE_BY_VALUE).map((niveau) => {
                  const n = c.niveaux.find((x) => x.confidence === niveau.value);
                  if (!n) return <td key={niveau.value} className="py-2 text-center text-muted-foreground">—</td>;
                  const part = n.justes / n.total;
                  return (
                    <td key={niveau.value} className="py-2 text-center tabular-nums">
                      <span
                        className="font-black"
                        style={{ color: part >= 0.6 ? "var(--candy-win-texte)" : part >= 0.35 ? "var(--candy-gold)" : "var(--candy-lose-texte)" }}
                        title={k.surTotal(n.justes, n.total)}
                      >
                        {k.pourcent(Math.round(part * 100))}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
