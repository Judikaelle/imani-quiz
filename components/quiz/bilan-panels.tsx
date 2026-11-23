import { enTexte } from "@/lib/apparence";
import type { Bilan } from "@/lib/duel/bilan";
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

const nombre = (n: number, decimales = 1) => n.toFixed(decimales).replace(".", ",");
const signe = (n: number, decimales = 1) => `${n >= 0 ? "+" : "−"}${nombre(Math.abs(n), decimales)}`;

export function nomDeMatiere(theme: string, noms: Map<string, string>): string {
  if (theme === "culture-generale") return "Toutes matières";
  if (theme === "plusieurs") return "Plusieurs matières";
  return noms.get(theme) ?? theme;
}

/** Le chiffre de tête : ce que rapporte une question, et si ça monte. */
export function Rendement({ bilan }: { bilan: Bilan }) {
  const ecart = bilan.tendance ? bilan.tendance.recentes - bilan.tendance.avant : null;

  return (
    <div className="candy-card p-7">
      <p className="mb-2 text-[calc(0.7rem*var(--echelle-texte,1))] font-black uppercase tracking-[0.3em] text-muted-foreground">
        Points par question
      </p>
      <p className="text-6xl font-black tabular-nums" style={{ color: "var(--candy-gold)" }}>
        {nombre(bilan.parQuestion)}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        sur {bilan.questions} question{bilan.questions > 1 ? "s" : ""} jouée{bilan.questions > 1 ? "s" : ""}
      </p>
      {/* La tendance demande deux fenêtres pleines : deux parties contre vingt
          ne se comparent pas, et un chiffre qui ment est pire que pas de
          chiffre. */}
      {ecart !== null && (
        <p className="mt-4 text-sm font-black" style={{ color: ecart >= 0 ? "var(--candy-win-texte)" : "var(--candy-lose-texte)" }}>
          {signe(ecart, 2)} sur tes dix dernières parties
          <span className="ml-2 font-medium text-muted-foreground">contre les dix précédentes</span>
        </p>
      )}
    </div>
  );
}

/** D'où viennent les points, terme à terme — le retour direct sur le barème. */
export function Ventilation({ bilan }: { bilan: Bilan }) {
  const v = bilan.ventilation;
  const lignes = [
    { quoi: "base", valeur: v.base, ton: "var(--foreground)" },
    { quoi: "bonnes réponses", valeur: v.bonneReponse, ton: "var(--candy-win)" },
    { quoi: "annonces", valeur: v.annonce, ton: v.annonce >= 0 ? "var(--candy-win)" : "var(--candy-lose)" },
    { quoi: "vitesse", valeur: v.vitesse, ton: "var(--candy-p1)" },
    { quoi: "séries", valeur: v.serie, ton: "var(--candy-gold)" },
    { quoi: "temps perdu", valeur: -v.saignee, ton: "var(--candy-lose)" },
  ];
  const echelle = Math.max(1, ...lignes.map((l) => Math.abs(l.valeur)));

  return (
    <div className="candy-card p-7">
      <h2 className="mb-1 text-lg font-black">D&apos;où viennent tes points</h2>
      <p className="mb-5 text-xs text-muted-foreground">
        Toutes parties confondues. C&apos;est le barème vu de loin : ce que tes annonces te rapportent vraiment, et ce
        que l&apos;hésitation te reprend.
      </p>
      <dl className="flex flex-col gap-2.5">
        {lignes.map((l) => (
          <div key={l.quoi} className="flex items-center gap-3 text-sm">
            <dt className="w-32 shrink-0 text-muted-foreground">{l.quoi}</dt>
            <dd className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className="h-2.5 rounded-full"
                style={{ width: `${(Math.abs(l.valeur) / echelle) * 100}%`, background: l.ton, minWidth: "2px" }}
              />
              <span className="shrink-0 font-black tabular-nums" style={{ color: enTexte(l.ton) }}>
                {signe(l.valeur, 0)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 border-t-2 border-border pt-3 text-sm">
        <span className="text-muted-foreground">total </span>
        <span className="text-xl font-black tabular-nums">{v.total}</span>
      </p>
    </div>
  );
}

/** Ce que chaque matière rapporte — par question, seule mesure comparable. */
export function ParMatiere({ bilan, noms }: { bilan: Bilan; noms: Map<string, string> }) {
  if (bilan.matieres.length === 0) return null;
  const pire = [...bilan.matieres].filter((m) => m.questions >= 5).sort((a, b) => a.parQuestion - b.parQuestion)[0];

  return (
    <div className="candy-card p-7">
      <h2 className="mb-1 text-lg font-black">Ce que chaque matière rapporte</h2>
      <p className="mb-5 text-xs text-muted-foreground">
        Par question, et non par partie : c&apos;est la seule façon de comparer une matière jouée deux fois à une
        jouée trente fois.
      </p>
      <ul className="flex flex-col gap-1">
        {bilan.matieres.map((m) => (
          <li key={m.theme} className="flex items-baseline gap-3 rounded-lg px-2 py-1.5 text-sm">
            <span className="flex min-w-0 flex-1 items-center gap-2">
              <span aria-hidden="true">{m.theme === "culture-generale" || m.theme === "plusieurs" ? "🎲" : themeIcon(m.theme)}</span>
              <span className="truncate">{nomDeMatiere(m.theme, noms)}</span>
            </span>
            <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {m.justes}/{m.questions}
            </span>
            <span className="w-14 shrink-0 text-right font-black tabular-nums">{nombre(m.parQuestion)}</span>
          </li>
        ))}
      </ul>
      {pire && (
        <p className="mt-4 text-xs text-muted-foreground">
          La plus coûteuse : <span className="font-black">{nomDeMatiere(pire.theme, noms)}</span>, à{" "}
          {nombre(pire.parQuestion)} point{Math.abs(pire.parQuestion) >= 2 ? "s" : ""} la question
          {pire.annonce < 0 && <> — et tes annonces y perdent {Math.abs(pire.annonce)} points.</>}
        </p>
      )}
    </div>
  );
}

/** La calibration, matière par matière : où l'on s'avance trop, où l'on se sous-estime. */
export function CalibrationParMatiere({ bilan, noms }: { bilan: Bilan; noms: Map<string, string> }) {
  if (bilan.calibration.length === 0) return null;

  return (
    <div className="candy-card p-7">
      <h2 className="mb-1 text-lg font-black">Ce que tu annonces, matière par matière</h2>
      <p className="mb-5 text-xs text-muted-foreground">
        La part de bonnes réponses derrière chaque niveau de certitude. C&apos;est le croisement que la calibration
        globale ne montre pas : on peut être juste en moyenne et s&apos;avancer bien trop sur un seul sujet.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[26rem] text-sm">
          <thead>
            <tr className="text-xs text-muted-foreground">
              <th className="pb-2 text-left font-normal">matière</th>
              {bilan.calibration[0].niveaux.length > 0 &&
                Object.values(CONFIDENCE_BY_VALUE).map((c) => (
                  <th key={c.value} className="pb-2 text-center font-normal" title={c.label}>
                    {c.emoji}
                  </th>
                ))}
            </tr>
          </thead>
          <tbody>
            {bilan.calibration.map((c) => (
              <tr key={c.theme} className="border-t-2 border-border">
                <td className="py-2 pr-3">{nomDeMatiere(c.theme, noms)}</td>
                {Object.values(CONFIDENCE_BY_VALUE).map((niveau) => {
                  const n = c.niveaux.find((x) => x.confidence === niveau.value);
                  if (!n) return <td key={niveau.value} className="py-2 text-center text-muted-foreground">—</td>;
                  const part = n.justes / n.total;
                  return (
                    <td key={niveau.value} className="py-2 text-center tabular-nums">
                      <span
                        className="font-black"
                        style={{ color: part >= 0.6 ? "var(--candy-win-texte)" : part >= 0.35 ? "var(--candy-gold)" : "var(--candy-lose-texte)" }}
                        title={`${n.justes} sur ${n.total}`}
                      >
                        {Math.round(part * 100)} %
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
