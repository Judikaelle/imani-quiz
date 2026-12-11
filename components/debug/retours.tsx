"use client";

import Link from "next/link";
import { useTransition } from "react";
import { marquerRetourAction } from "@/app/retours/actions";
import type { Retour } from "@/lib/retours/retours";

/** Debug › Retours : ce que les joueurs écrivent depuis « Un retour ? » (lib/retours/retours.ts). */
export function Retours({ retours, vue }: { retours: Retour[]; vue: "a-traiter" | "traites" }) {
  const [enCours, lancer] = useTransition();
  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Vue des retours" className="flex gap-4 text-sm font-bold">
        <Link href="/debug?onglet=retours" aria-current={vue === "a-traiter" ? "page" : undefined} className="underline aria-[current=page]:no-underline">À traiter</Link>
        <Link href="/debug?onglet=retours&vue=traites" aria-current={vue === "traites" ? "page" : undefined} className="underline aria-[current=page]:no-underline">Traités</Link>
      </nav>
      {retours.length === 0 && <p className="text-muted-foreground">Rien ici.</p>}
      <ul className="flex flex-col gap-3">
        {retours.map((r) => (
          <li key={r.id} className="candy-card flex flex-col gap-2 p-5">
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground">{r.pseudo}</strong>
              {r.username ? "" : " (sans session)"} · {r.createdAt.toLocaleString("fr-FR")} · {r.page ?? "?"} · {r.langue ?? "?"} · v{r.version}
            </p>
            <p className="whitespace-pre-wrap">{r.message}</p>
            <button
              type="button"
              disabled={enCours}
              onClick={() => lancer(() => marquerRetourAction(r.id, vue === "a-traiter"))}
              className="candy-btn w-fit px-4 py-1.5 text-xs"
              style={{ background: "var(--card)", borderColor: "var(--border)" }}
            >
              {vue === "a-traiter" ? "Traité" : "Remettre à traiter"}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
