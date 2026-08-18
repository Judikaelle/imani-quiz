"use client";

/**
 * L'écran de menu, avant les questions.
 *
 * Il remplace la salle d'attente, qui disait « Salle d'attente » puis
 * proposait un bouton : correct, mais c'était un formulaire, pas l'entrée d'un
 * jeu. Ici les deux joueurs ont leur emplacement, aux couleurs qu'ils garderont
 * toute la partie, et l'emplacement vide attend visiblement quelqu'un.
 *
 * Le code n'apparaît que tant qu'il sert — une fois l'adversaire arrivé, il
 * n'a plus rien à faire là.
 */
function Slot({
  name,
  ready,
  color,
  side,
}: {
  name: string | null;
  ready: boolean;
  color: string;
  side: "left" | "right";
}) {
  return (
    <div
      className={`${side === "left" ? "duel-from-left" : "duel-from-right"} flex flex-1 flex-col items-center gap-2 rounded-3xl border-[3px] px-4 py-6 text-center transition-colors duration-500`}
      style={{
        borderColor: name ? color : "var(--border)",
        background: name ? `color-mix(in srgb, ${color} 14%, var(--card))` : "color-mix(in srgb, var(--card) 45%, transparent)",
        boxShadow: "0 6px 0 var(--candy-shadow)",
      }}
    >
      <span className="text-5xl leading-none">{name ? (ready ? "😎" : "🙂") : "❓"}</span>
      <span className="text-lg font-black leading-tight" style={{ color: name ? color : "var(--muted-foreground)" }}>
        {name ?? "En attente"}
      </span>
      <span
        className={`rounded-full border-2 px-2.5 py-0.5 text-[0.7rem] font-black uppercase tracking-widest ${
          name && !ready ? "duel-pulse" : ""
        }`}
        style={{
          borderColor: ready ? "var(--candy-win)" : "var(--border)",
          color: ready ? "var(--candy-win)" : "var(--muted-foreground)",
        }}
      >
        {name ? (ready ? "Prêt" : "Pas prêt") : "Libre"}
      </span>
    </div>
  );
}

export function DuelMenu({
  code,
  me,
  them,
  myReady,
  theirReady,
  totalQuestions,
  mode,
  timerSeconds,
  onReady,
}: {
  code: string;
  me: string;
  them: string | null;
  myReady: boolean;
  theirReady: boolean;
  totalQuestions: number;
  mode: "qcm" | "libre";
  timerSeconds: number;
  onReady: () => void;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-9rem)] max-w-2xl flex-col items-center justify-center gap-6 px-6 py-8 text-center">
      <div className="duel-drop">
        <p className="text-[0.7rem] font-black uppercase tracking-[0.3em] text-muted-foreground">Duel</p>
        <h1 className="candy-title text-6xl sm:text-7xl" style={{ color: "var(--candy-gold)" }}>
          Duel Quiz
        </h1>
      </div>

      {!them && (
        <div className="duel-boing">
          <p className="mb-2 text-sm text-muted-foreground">Partage ce code&nbsp;:</p>
          <p className="duel-wobble candy-card inline-block px-7 py-3 text-4xl font-black tracking-[0.3em]">{code}</p>
        </div>
      )}

      <div className="flex w-full items-stretch justify-center gap-3">
        <Slot name={me} ready={myReady} color="var(--candy-p1)" side="left" />
        <span className="duel-slam self-center text-lg font-black text-muted-foreground">VS</span>
        <Slot name={them} ready={theirReady} color="var(--candy-p2)" side="right" />
      </div>

      {/* Les règles de la manche, en une ligne — c'est ce qu'on veut vérifier
          juste avant de s'engager. */}
      <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
        <span className="rounded-full border-2 border-border px-3 py-1">{totalQuestions} questions</span>
        <span className="rounded-full border-2 border-border px-3 py-1">{mode === "qcm" ? "QCM" : "Texte libre"}</span>
        <span className="rounded-full border-2 border-border px-3 py-1">{timerSeconds} s de base</span>
      </div>

      <button
        type="button"
        disabled={!them || myReady}
        onClick={onReady}
        className="duel-boing candy-btn px-10 py-4 text-xl text-white disabled:opacity-50"
        style={{
          background: myReady ? "var(--candy-p1)" : "var(--candy-win)",
          borderColor: myReady ? "var(--candy-p1-deep)" : "var(--candy-win-deep)",
          animationDelay: "260ms",
        }}
      >
        {!them ? "En attente d'un adversaire…" : myReady ? "Prêt — on attend l'autre…" : "Je suis prêt·e"}
      </button>

      <p className="max-w-sm text-xs text-muted-foreground">
        Dix questions muettes&nbsp;: ni bonne réponse, ni score. Tout se dévoile à la fin.
      </p>
    </div>
  );
}
