"use client";

/**
 * La bonne réponse, enfin dite.
 *
 * ---------------------------------------------------------------------------
 * CE QU'ELLE RÉPARE
 * ---------------------------------------------------------------------------
 * Le Battle Royale était le SEUL mode sans révélation : l'Entraînement corrige
 * sur place, le Duel et le Multijoueur ont leur projecteur, et ici le seul
 * verdict était un cœur en moins — on perdait une vie sans savoir sur quoi.
 *
 * Et ça ne coûte pas un octet de plus : `solution` et `parChoix` voyagent dans
 * CHAQUE charge de charnière depuis que le transport existe
 * (`lib/multi/resolution.ts`), et aucun composant ne les lisait.
 *
 * ---------------------------------------------------------------------------
 * POURQUOI L'ÉNONCÉ N'EST PAS REDESSINÉ
 * ---------------------------------------------------------------------------
 * La charge qui résout le tour N porte la question du tour N+1 : l'énoncé qui
 * vient de fermer n'est plus en main. On a essayé de le garder d'un tour sur
 * l'autre — c'est ce que suggère la docstring de `solution`, « l'énoncé et les
 * propositions, le client les a déjà » — et ça demandait un état de plus,
 * synchronisé à la main au moment précis où la charge se remplace.
 *
 * Ça n'était pas nécessaire : `parChoix` porte les propositions RÉELLEMENT
 * choisies, et la solution est donnée. La liste se reconstruit donc d'ici, sans
 * rien à garder. Une proposition que PERSONNE n'a prise n'y figure pas, et ce
 * n'est pas une perte : elle n'aurait rien à raconter. Ce qui est montré est ce
 * sur quoi la table s'est partagée.
 *
 * L'énoncé, lui, ne revient pas — il a été lu quinze secondes plus tôt, et ce
 * que cet écran doit dire est la RÉPONSE.
 *
 * ---------------------------------------------------------------------------
 * LA RÈGLE DE LA MAISON
 * ---------------------------------------------------------------------------
 * L'état d'arrivée est écrit en clair : la tuile juste est verte, la coche est
 * tracée, les parts sont à leur largeur. Chaque animation n'a qu'une image de
 * DÉPART. Sous `prefers-reduced-motion`, tout est donc déjà lisible, sans rien
 * figé à mi-course.
 */
export function RevelationDeRoyale({
  solution,
  parChoix,
  monChoix,
  repondants,
}: {
  solution: string;
  parChoix: Record<string, number>;
  /** Ce que ce joueur a répondu, ou null s'il s'est tu. */
  monChoix: string | null;
  repondants: number;
}) {
  // La bonne réponse d'abord — même si personne ne l'a trouvée, donc même si
  // `parChoix` ne la connaît pas — puis les autres, de la plus prise à la moins
  // prise. Un Set garde l'ordre d'insertion et ôte le doublon.
  const propositions = [...new Set([solution, ...Object.keys(parChoix).sort((a, b) => parChoix[b] - parChoix[a])])];
  const part = (choix: string) => (repondants > 0 ? Math.round(((parChoix[choix] ?? 0) / repondants) * 100) : 0);

  return (
    <div
      data-royale-revelation=""
      className="mx-auto flex w-full max-w-3xl flex-col gap-5 pt-[max(5vh,4.5rem)]"
    >
      <div className="flex items-baseline gap-3">
        <span className="candy-title text-3xl leading-none" style={{ color: "var(--candy-win)" }}>
          La bonne réponse
        </span>
        {monChoix === null && (
          <span className="text-xs font-black uppercase tracking-widest" style={{ color: "var(--candy-lose)" }}>
            Tu n&apos;as pas répondu
          </span>
        )}
      </div>

      <div className="candy-card flex flex-col gap-5 p-5 sm:p-6">
        <div className="grid gap-3 sm:grid-cols-2">
          {propositions.map((choix) => {
            const juste = choix === solution;
            const mien = monChoix === choix;
            const compte = parChoix[choix] ?? 0;

            return (
              <div
                key={choix}
                data-proposition-revelee={choix}
                data-juste={juste ? "" : undefined}
                className={`relative flex flex-col gap-3 overflow-hidden rounded-3xl border-[3px] p-4 ${
                  juste ? "royale-leve" : mien ? "royale-tressaut" : "royale-eteint"
                }`}
                style={{
                  background: "var(--card)",
                  borderColor: juste
                    ? "var(--candy-win)"
                    : mien
                      ? "var(--candy-lose)"
                      : "color-mix(in srgb, var(--foreground) 15%, transparent)",
                  boxShadow: juste
                    ? "0 5px 0 color-mix(in srgb, var(--candy-win) 40%, transparent)"
                    : "0 5px 0 color-mix(in srgb, var(--foreground) 18%, transparent)",
                  /* L'arrivée est écrite ici, et l'animation la rejoint. */
                  scale: juste ? "1.03" : "1",
                  opacity: juste || mien ? 1 : 0.52,
                  filter: juste || mien ? undefined : "grayscale(.55)",
                }}
              >
                {/* Le vert inonde la tuile de gauche à droite. */}
                {juste && <span className="royale-flot absolute inset-0" style={{ background: "var(--candy-win-deep)" }} />}

                <div className="relative flex items-center gap-3">
                  {juste ? (
                    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
                      <path
                        className="royale-coche"
                        d="M7 17.5 13 23.5 25.5 9.5"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeDasharray="40"
                        strokeDashoffset="0"
                      />
                    </svg>
                  ) : mien ? (
                    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true" className="shrink-0">
                      <path
                        d="M9 9 23 23 M23 9 9 23"
                        fill="none"
                        stroke="var(--candy-lose)"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  ) : null}
                  <span className="text-lg font-black" style={{ color: juste ? "#ffffff" : "var(--foreground)" }}>
                    {choix}
                  </span>
                  {mien && !juste && (
                    <span
                      className="ml-auto shrink-0 text-[0.6rem] font-black uppercase tracking-widest"
                      style={{ color: "var(--candy-lose)" }}
                    >
                      Ton choix
                    </span>
                  )}
                </div>

                <div className="relative flex flex-col gap-1.5">
                  <div
                    className="h-2.5 overflow-hidden rounded-full"
                    style={{ background: juste ? "rgba(13,4,24,.35)" : "var(--accent)" }}
                  >
                    <div
                      className="royale-part h-full rounded-full"
                      style={{
                        width: `${part(choix)}%`,
                        background: juste ? "#ffffff" : mien ? "var(--candy-lose)" : "var(--muted-foreground)",
                      }}
                    />
                  </div>
                  <span
                    className="royale-compte text-xs font-extrabold"
                    style={{ color: juste ? "#ffffff" : "var(--muted-foreground)" }}
                  >
                    {compte} sur {repondants}
                    {juste && compte > 0 ? (compte > 1 ? " l’ont trouvée" : " l’a trouvée") : ""}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
