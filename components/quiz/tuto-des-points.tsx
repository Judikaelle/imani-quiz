"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";
import { DUEL_POINTS_BASE, SAIGNEE_INTERVAL_MS } from "@/lib/duel/scoring";
import { CroixDeFermeture } from "@/components/ui/croix-de-fermeture";
import { echelleDeCertitude, paliersDeSaignee, questionRatee, termesDuBareme } from "@/lib/duel/tuto";

/**
 * Comment on marque des points, en trois pages.
 *
 * Posé dans le salon : c'est le seul temps mort du jeu — on attend l'autre,
 * on ne fait rien — et c'est juste avant que ça compte. Pendant la partie il
 * n'y a pas de place pour lire, et après le projecteur montre le résultat
 * sans jamais expliquer la règle.
 *
 * La deuxième page est celle qui justifie tout l'écran. L'échelle de
 * certitude est **asymétrique** — la punition monte plus vite que la
 * récompense — et rien dans le jeu ne le dit : on le découvre en perdant cinq
 * points sur une question qu'on croyait tenir.
 *
 * Aucun nombre n'est écrit ici : tout vient de lib/duel/tuto.ts, qui les lit
 * dans le barème. Un tuto qui recopie devient faux au premier réglage changé.
 */

const TONS: Record<"or" | "rouge" | "neutre", { fond: string; encre: string }> = {
  or: { fond: "var(--candy-gold)", encre: "var(--candy-ink)" },
  rouge: { fond: "var(--candy-lose)", encre: "#fff" },
  neutre: { fond: "var(--accent)", encre: "var(--muted-foreground)" },
};

function Pastille({ valeur, ton = "or" }: { valeur: string | number; ton?: "or" | "rouge" | "neutre" }) {
  const n = typeof valeur === "number" ? valeur : null;
  const choisi = n === null ? ton : n > 0 ? "or" : n < 0 ? "rouge" : "neutre";
  const { fond, encre } = TONS[choisi];
  const texte = n === null ? valeur : `${n >= 0 ? "+" : "−"}${Math.abs(n)}`;
  return (
    <span
      className="inline-block min-w-11 rounded-full px-2.5 py-1 text-center text-sm font-black tabular-nums"
      style={{ background: fond, color: encre }}
    >
      {texte}
    </span>
  );
}

function PageDuBareme() {
  return (
    <>
      <p className="mb-5 text-sm leading-relaxed">
        Des entiers, et rien d&apos;autre&nbsp;: tu dois pouvoir suivre ton score de tête. Voici tout ce qui
        s&apos;additionne à la fin d&apos;une question.
      </p>
      <ul className="candy-card divide-y-2 divide-border px-5 py-1">
        {termesDuBareme().map((t) => (
          <li key={t.quoi} className="flex items-center justify-between gap-4 py-3">
            <span className="min-w-0">
              <span className="block text-sm font-black">{t.quoi}</span>
              <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{t.pourquoi}</span>
            </span>
            <Pastille valeur={t.valeur} ton={t.ton} />
          </li>
        ))}
      </ul>
      <p className="mt-5 text-xs leading-relaxed text-muted-foreground">
        Au projecteur, chaque question rejoue son addition terme à terme&nbsp;: tu vois exactement d&apos;où viennent
        tes points.
      </p>
    </>
  );
}

function PageDeLaCertitude() {
  const echelle = echelleDeCertitude();
  return (
    <>
      <p className="mb-5 text-sm leading-relaxed">
        Après avoir répondu, tu annonces à quel point tu y crois. C&apos;est ce choix qui valide ta réponse — et il
        vaut des points, dans les deux sens.
      </p>
      <div className="candy-card px-5 py-1">
        <div className="grid grid-cols-[1fr_4.5rem_4.5rem] items-end gap-3 pb-2 pt-3">
          <span />
          <span className="text-center text-[0.6rem] font-black uppercase tracking-widest" style={{ color: "var(--candy-win-texte)" }}>
            Si juste
          </span>
          <span className="text-center text-[0.6rem] font-black uppercase tracking-widest" style={{ color: "var(--candy-lose-texte)" }}>
            Si faux
          </span>
        </div>
        {echelle.map((c) => (
          <div key={c.value} className="grid grid-cols-[1fr_4.5rem_4.5rem] items-center gap-3 border-t-2 border-border py-3">
            <span className="flex min-w-0 items-center gap-3">
              <span className="text-2xl leading-none" aria-hidden="true">
                {c.emoji}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-black">{c.label}</span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                  Raté, la question vaut {questionRatee(c)}.
                </span>
              </span>
            </span>
            <span className="text-center">
              <Pastille valeur={c.juste} />
            </span>
            <span className="text-center">
              <Pastille valeur={c.faux} />
            </span>
          </div>
        ))}
      </div>
      <p className="mt-5 text-sm leading-relaxed">
        <strong style={{ color: "var(--candy-gold)" }}>La punition monte plus vite que la récompense.</strong> C&apos;est
        voulu&nbsp;: sans ça, tout le monde annoncerait « les yeux fermés » à chaque question. Là, chaque cran a une
        plage où il est le meilleur choix — et l&apos;annonce devient une décision.
      </p>
    </>
  );
}

function PageDuTemps() {
  const paliers = paliersDeSaignee([3, 9, 18, 30]);
  return (
    <>
      <p className="mb-5 text-sm leading-relaxed">
        Le chrono ne ferme pas la question&nbsp;: il commence à manger ton score. Il court jusqu&apos;à ce que tu
        annonces ta certitude — pas jusqu&apos;à ton clic sur une proposition.
      </p>
      <div className="candy-card px-5 py-4">
        <p className="mb-3 text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">
          Ce que coûte le retard, un prélèvement toutes les {SAIGNEE_INTERVAL_MS / 1000} secondes
        </p>
        <div className="flex flex-wrap items-end gap-2">
          {paliers.map((p) => (
            <span key={p.secondes} className="flex flex-col items-center gap-1.5">
              <Pastille valeur={-p.cout} />
              <span className="text-[0.65rem] font-bold text-muted-foreground">{p.secondes} s</span>
            </span>
          ))}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
          Il se prélève sur ce que tu as déjà marqué, jamais sur la question&nbsp;: ton score descend jusqu&apos;à zéro
          et s&apos;y arrête.
        </p>
      </div>
      <p className="mt-5 text-sm leading-relaxed">
        <strong style={{ color: "var(--candy-lose-texte)" }}>Ne pas répondre du tout ne rapporte rien</strong> — pas même la
        base de {DUEL_POINTS_BASE} — et le temps continue de prendre sur ce que tu as. Répondre faux vaut toujours
        mieux que se taire.
      </p>
    </>
  );
}

const PAGES = [
  { titre: "Le barème", corps: PageDuBareme },
  { titre: "Ta certitude", corps: PageDeLaCertitude },
  { titre: "Le temps", corps: PageDuTemps },
];

export function TutoDesPoints() {
  const [ouvert, setOuvert] = useState(false);
  const [page, setPage] = useState(0);
  // `aria-modal` promet que rien n'existe derrière : la tabulation ressortait
  // pourtant vers « Lancer la partie », caché sous le voile.
  const boite = useRef<HTMLDivElement>(null);
  usePiegeAFocus(boite, ouvert);

  // Échap referme, comme toute fenêtre du jeu.
  useEffect(() => {
    if (!ouvert) return;
    const auClavier = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    // B à la manette, qui déclenchait sinon le retour du salon.
    const fermer = () => setOuvert(false);
    window.addEventListener("keydown", auClavier);
    window.addEventListener("duel:fermer", fermer);
    return () => {
      window.removeEventListener("keydown", auClavier);
      window.removeEventListener("duel:fermer", fermer);
    };
  }, [ouvert]);

  const Corps = PAGES[page].corps;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPage(0);
          setOuvert(true);
        }}
        className="candy-btn flex items-center gap-2.5 bg-card px-4 py-2 text-xs"
      >
        <span
          className="grid size-5 place-items-center rounded-full text-[0.7rem] font-black"
          style={{ background: "var(--candy-gold)", color: "var(--candy-ink)" }}
          aria-hidden="true"
        >
          ?
        </span>
        Comment on marque des points
      </button>

      {/* RENDUE DANS <body>, ET NON SUR PLACE. Le bouton vit dans des écrans
          posés en `relative z-10` — le salon, le menu du duel —, et ce
          conteneur bornait la fenêtre : son z-60 n'y valait qu'à l'intérieur,
          si bien que la barre système, les stickers et la légende de la
          manette passaient par-dessus le voile, et restaient cliquables. */}
      {ouvert &&
        createPortal(
          <div
            ref={boite}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-tuto"
            className="fixed inset-0 z-[60] grid place-items-center bg-black/70 px-4 py-6"
          >
            <div className="candy-card flex max-h-full w-full max-w-xl flex-col overflow-y-auto p-6 text-left">
              <div className="mb-1 flex items-start justify-between gap-4">
                <p className="text-[0.6rem] font-black uppercase tracking-widest text-muted-foreground">
                  Comment on marque des points — {page + 1} sur {PAGES.length}
                </p>
                <CroixDeFermeture onFermer={() => setOuvert(false)} />
              </div>
              <h2 id="titre-tuto" className="candy-title mb-3 text-4xl" style={{ color: "var(--candy-gold)" }}>
                {PAGES[page].titre}
              </h2>

              <Corps />

              <div className="mt-6 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {PAGES.map((p, i) => (
                    <span
                      key={p.titre}
                      className={`h-1.5 rounded-full transition-all ${i === page ? "w-5 bg-foreground" : "w-2 bg-border"}`}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  {page > 0 && (
                    <button type="button" onClick={() => setPage(page - 1)} className="candy-btn bg-card px-4 py-2 text-xs">
                      ‹ Retour
                    </button>
                  )}
                  <button
                    type="button"
                    data-gamepad-default=""
                    // Le focus entre dans la fenêtre à l'ouverture : il restait
                    // sur le bouton qui l'avait ouverte, derrière le voile.
                    autoFocus
                    onClick={() => (page === PAGES.length - 1 ? setOuvert(false) : setPage(page + 1))}
                    className="candy-btn px-5 py-2 text-xs text-[var(--candy-ink)]"
                    style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
                  >
                    {page === PAGES.length - 1 ? "J'ai compris" : "Suivant ›"}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
