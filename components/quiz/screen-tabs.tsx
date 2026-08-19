"use client";

import { type ReactNode, useState, useTransition, ViewTransition } from "react";

/**
 * Créer / Rejoindre / Historique as one visible panel at a time, instead of
 * stacking every block vertically — the config screens (/duel, /duel/match)
 * were spilling well past a single viewport with everything shown at once.
 * The shell (title, tab row) stays put; only the active panel scrolls if its
 * own content runs long (a growing history list, say) — the "no scroll"
 * goal is about the page as a whole, not about ruling out a bounded list
 * ever needing its own scrollbar.
 */
export function ScreenTabs({ tabs, accent = "var(--candy-p1)" }: { tabs: { id: string; label: string; content: ReactNode }[]; accent?: string }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const [, startTransition] = useTransition();
  const activeTab = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="mb-4 flex gap-2" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={t.id === activeTab?.id}
            onClick={() => startTransition(() => setActive(t.id))}
            className={`candy-btn flex-1 px-3 py-2 text-sm ${t.id === activeTab?.id ? "text-white" : "bg-card"}`}
            style={t.id === activeTab?.id ? { background: accent, borderColor: "var(--candy-p1-deep)" } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <ViewTransition key={activeTab?.id} name="tab-panel" share="auto" enter="auto">
          {activeTab?.content}
        </ViewTransition>
      </div>
    </div>
  );
}
