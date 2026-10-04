"use client";

import { useEffect } from "react";
import { rapporterErreur } from "@/lib/erreurs/rapport";

/**
 * Le dernier filet : une erreur dans la mise en page racine elle-même.
 *
 * À ce niveau, rien de l'application n'est monté — ni la barre système, ni les
 * polices, ni la feuille de style, qui vit dans la mise en page qu'on est en
 * train de remplacer. D'où le html/body écrits à la main et les styles en
 * ligne : tout ce qui viendrait d'ailleurs pourrait être précisément ce qui a
 * cassé.
 *
 * Il ne se voit presque jamais. C'est quand il se voit qu'il compte. Son
 * bouton appelle `retry()`, qui redemande la mise en page au serveur — pas
 * `reset()`, qui rejouait ce qui venait de casser (voir
 * lib/erreurs/reessayer.test.ts).
 */
export default function ErreurGlobale({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    rapporterErreur(error, "mise en page racine", error.digest);
  }, [error]);

  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "#1d1533",
          color: "#f4f0ff",
          fontFamily: "system-ui, sans-serif",
          textAlign: "center",
          padding: "2rem",
        }}
      >
        <div>
          <h1 style={{ fontSize: "1.75rem", margin: "0 0 0.75rem" }}>Tricky Quiz n&apos;a pas pu démarrer</h1>
          <p style={{ opacity: 0.7, margin: "0 0 1.5rem", fontSize: "0.95rem" }}>
            L&apos;incident est remonté. Un rechargement suffit le plus souvent.
          </p>
          <button
            type="button"
            onClick={retry}
            style={{
              background: "#37d399",
              color: "#12102a",
              border: "3px solid #1f9e73",
              borderRadius: "2rem",
              padding: "0.75rem 2rem",
              fontSize: "1rem",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Recharger
          </button>
          {error.digest && (
            <p style={{ marginTop: "2rem", fontFamily: "monospace", fontSize: "0.7rem", opacity: 0.5 }}>
              réf. {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
