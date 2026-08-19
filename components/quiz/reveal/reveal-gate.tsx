"use client";

/** Holds the reveal back until someone asks for it. */
export function RevealGate({ total, onStart, onDone }: { total: number; onStart: () => void; onDone: () => void }) {
  return (
    <div className="mx-auto flex min-h-[calc(100dvh-8rem)] max-w-md flex-col items-center justify-center px-6 text-center">
      <p className="duel-rise text-xs font-black uppercase tracking-[0.3em] text-muted-foreground">Duel terminé</p>
      <h1 className="duel-slam candy-title my-3 text-6xl" style={{ color: "var(--candy-gold)" }}>
        {total} questions
      </h1>
      <p className="duel-rise mb-8 text-sm text-muted-foreground" style={{ animationDelay: "200ms" }}>
        Vous n&apos;avez rien vu de la partie. Ni les réponses, ni les points.
      </p>
      <button
        type="button"
        onClick={onStart}
        className="duel-boing candy-btn px-10 py-4 text-xl text-white"
        style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
      >
        Lancer le reveal
      </button>
      <button type="button" onClick={onDone} className="mt-6 text-xs text-muted-foreground underline hover:text-foreground">
        Aller directement au récapitulatif
      </button>
    </div>
  );
}
