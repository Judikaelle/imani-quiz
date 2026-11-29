"use client";

import { useEffect } from "react";
import { dictionnaire } from "@/lib/i18n/dictionnaire";
import { estLangue, LANGUE_DE_REPLI, type Langue } from "@/lib/i18n/langues";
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
/**
 * La langue de la page qui vient de casser : la mise en page racine, qui la
 * pose sur `<html lang>`, est précisément ce qu'on remplace, et le fournisseur
 * de langue avec elle. À défaut de document (rendu serveur), le repli.
 */
function langueDeLaPage(): Langue {
  const lang = typeof document === "undefined" ? undefined : document.documentElement.lang;
  return estLangue(lang) ? lang : LANGUE_DE_REPLI;
}

export default function ErreurGlobale({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const langue = langueDeLaPage();
  const t = dictionnaire(langue).erreur;
  useEffect(() => {
    rapporterErreur(error, "mise en page racine", error.digest);
  }, [error]);

  return (
    <html lang={langue} suppressHydrationWarning>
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
          <h1 style={{ fontSize: "1.75rem", margin: "0 0 0.75rem" }}>{t.demarrage}</h1>
          <p style={{ opacity: 0.7, margin: "0 0 1.5rem", fontSize: "0.95rem" }}>
            {t.incidentRemonte}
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
            {t.recharger}
          </button>
          {error.digest && (
            <p style={{ marginTop: "2rem", fontFamily: "monospace", fontSize: "0.7rem", opacity: 0.5 }}>
              {t.reference} {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
