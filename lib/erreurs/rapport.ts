"use client";

/**
 * Ce qu'on fait d'une erreur qui arrive chez quelqu'un d'autre.
 *
 * Rien ne remontait : une exception chez l'adversaire n'atteignait jamais
 * personne, et on l'apprenait s'il pensait à le dire. Elle part maintenant au
 * serveur, qui l'écrit dans son journal — celui de l'hébergeur, consultable
 * après coup.
 *
 * Trois règles, toutes tirées du fait qu'un rapport d'erreur ne doit jamais
 * devenir un problème à son tour :
 *
 * - il ne rejette pas, il ne lève pas, il ne réessaie pas ;
 * - il part en `keepalive`, pour survivre à la page qui se ferme dans la
 *   foulée — une erreur fatale est précisément celle qu'on perdrait ;
 * - il ne se répète pas : la même erreur dans une boucle de rendu enverrait
 *   des milliers de requêtes, et le journal deviendrait illisible au moment
 *   exact où il compte.
 */

/** Les signatures déjà envoyées pendant cette visite. */
const dejaVues = new Set<string>();
/** Au-delà, on se tait : une page qui produit trente erreurs distinctes est cassée, pas bavarde. */
const MAX_PAR_VISITE = 30;

export interface RapportErreur {
  message: string;
  /** Où ça s'est produit, en clair : « salle de duel », « limite de rendu »… */
  ou: string;
  pile?: string;
  /** L'empreinte que Next donne aux erreurs serveur, pour recouper avec son propre journal. */
  digest?: string;
}

function signature(r: RapportErreur): string {
  return `${r.ou}|${r.message}`;
}

export function rapporterErreur(erreur: unknown, ou: string, digest?: string): void {
  if (typeof window === "undefined") return;
  const message = erreur instanceof Error ? erreur.message : String(erreur);
  const rapport: RapportErreur = {
    message: message.slice(0, 500),
    ou,
    pile: erreur instanceof Error ? erreur.stack?.slice(0, 2000) : undefined,
    digest,
  };
  const clef = signature(rapport);
  if (dejaVues.has(clef) || dejaVues.size >= MAX_PAR_VISITE) return;
  dejaVues.add(clef);

  try {
    void fetch("/api/erreur", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(rapport),
      keepalive: true,
    }).catch(() => {
      /* le réseau est peut-être précisément ce qui a lâché */
    });
  } catch {
    /* même raison */
  }
}
