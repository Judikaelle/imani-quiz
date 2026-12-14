import Link from "next/link";
import { DessinQuiSeJoue } from "@/components/debug/dessin-qui-se-joue";
import type { FicheDeDessin, RevueDesDessins as Revue } from "@/lib/debug/revue-des-dessins";
import { lienDuContenu } from "@/lib/debug/onglets";

/**
 * Debug › Dessins : chaque question dessinée, son dessin qui se joue à côté
 * (lib/debug/revue-des-dessins.ts). Une page qu'on fait défiler, sans rien
 * déplier ni cliquer.
 */

/** L'astuce, son crochet en gras : « [HEXA] veut dire six » → **HEXA** veut dire six. */
function Astuce({ texte }: { texte: string }) {
  const morceaux = texte.split(/\[([^\]]+)\]/);
  return (
    <>
      {morceaux.map((m, i) => (i % 2 ? <strong key={i}>{m}</strong> : m))}
    </>
  );
}

function Fiche({ fiche, n }: { fiche: FicheDeDessin; n: number }) {
  return (
    <li className="candy-panel flex flex-col gap-4 px-4 py-4 sm:flex-row" data-fiche-de-dessin={fiche.dessin}>
      <DessinQuiSeJoue nom={fiche.dessin} />
      <div className="flex min-w-0 flex-1 flex-col gap-2 text-sm">
        <p className="font-mono text-[calc(0.7rem*var(--echelle-texte,1))] text-muted-foreground">
          {n} · 🖍 {fiche.dessin}
          {fiche.id && (
            <>
              {" · "}
              <Link href={lienDuContenu("corpus", { q: fiche.id })} className="underline">
                {fiche.id}
              </Link>
            </>
          )}
        </p>
        {fiche.question ? (
          <p className="text-base font-black">{fiche.question}</p>
        ) : (
          <p className="font-bold text-muted-foreground">Cette base n&apos;a pas la question que la table du corpus relie à ce dessin.</p>
        )}
        {fiche.choix.length > 0 && (
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {fiche.choix.map((c) => (
              <li
                key={c}
                className={c === fiche.bonne ? "font-black" : "text-muted-foreground"}
                style={c === fiche.bonne ? { color: "var(--candy-win-texte)" } : undefined}
              >
                {c === fiche.bonne ? "✔" : "·"} {c}
              </li>
            ))}
          </ul>
        )}
        {fiche.bonne && fiche.choix.length === 0 && (
          <p>
            <span className="text-xs uppercase tracking-widest text-muted-foreground">Réponse</span>{" "}
            <span className="font-black" style={{ color: "var(--candy-win-texte)" }}>
              {fiche.bonne}
            </span>
          </p>
        )}
        {fiche.info && <p className="whitespace-pre-line break-words">{fiche.info}</p>}
        {fiche.astuce ? (
          <p
            className="rounded-xl border-[3px] px-4 py-2 font-bold"
            style={{ borderColor: "var(--candy-gold)", background: "color-mix(in srgb, var(--candy-gold) 10%, transparent)" }}
          >
            💡 <Astuce texte={fiche.astuce} />
          </p>
        ) : (
          fiche.question && <p className="text-xs text-muted-foreground">Pas d&apos;astuce.</p>
        )}
        {fiche.aVerifier && <p className="text-xs text-muted-foreground">À vérifier : {fiche.aVerifier}</p>}
      </div>
    </li>
  );
}

function Groupe({ titre, explication, fiches }: { titre: string; explication: string; fiches: readonly FicheDeDessin[] }) {
  if (!fiches.length) return null;
  return (
    <section>
      <h2 className="mb-1 text-[15px] font-semibold">
        {titre} <span className="text-muted-foreground tabular-nums">· {fiches.length}</span>
      </h2>
      <p className="mb-3 text-xs text-muted-foreground">{explication}</p>
      <ol className="flex flex-col gap-3">
        {fiches.map((f, i) => (
          <Fiche key={f.cle} fiche={f} n={i + 1} />
        ))}
      </ol>
    </section>
  );
}

export function RevueDesDessins({ corpus, introuvables, catalogue, demo }: Revue) {
  const total = corpus.length + catalogue.length + demo.length;
  return (
    <div className="flex flex-col gap-8">
      <p className="text-sm text-muted-foreground">
        {total} questions avec un dessin. Chaque dessin se joue quand il arrive à l&apos;écran, sans le son&nbsp;; un clic
        le rejoue.
        {introuvables > 0 && ` ${introuvables} questions de la table du corpus manquent à cette base : leur dessin se montre seul.`}
      </p>
      <Groupe
        titre="Dans le corpus"
        explication="Les questions de la base, telles qu'on les lit en partie : leur dessin paraît dans la bulle de fin, en Battle Royale."
        fiches={corpus}
      />
      <Groupe
        titre="Pas encore dans le corpus"
        explication="Écrites pour leur dessin (lib/dessins/lots/) : le dessin s'affichera dès que la question entrera dans la base, retrouvée par son énoncé."
        fiches={catalogue}
      />
      <Groupe titre="Démo" explication="Les questions des comptes de démonstration (lib/duel/demo-questions.ts)." fiches={demo} />
    </div>
  );
}
