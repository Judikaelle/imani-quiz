import type { ErreurAEnregistrer } from "@/lib/erreurs/journal";

/**
 * Une panne du serveur sonne sur Discord.
 *
 * Le journal des erreurs (Debug › Système) suppose qu'on aille le lire : une
 * panne en pleine soirée y attendait le lendemain. Le webhook d'un salon
 * Discord — `ALERTE_DISCORD_WEBHOOK`, posé chez Vercel par Pierre — reçoit la
 * première occurrence de chaque panne, puis plus rien pour elle pendant une
 * heure. Sans la variable, rien ne part.
 *
 * Le message dit la route, l'erreur, la réf. et la version — jamais le nom de
 * qui jouait : un salon Discord n'est pas le journal du jeu.
 */
export const ECART_DES_ALERTES_MS = 60 * 60_000;

/** Les pannes déjà sonnées par cette instance du serveur, et quand. */
const sonnees = new Map<string, number>();

/** Faut-il sonner pour cette panne ? Se souvient de la réponse, et oublie ce qui a passé l'heure. */
export function doitAlerter(cle: string, maintenant: number, vues: Map<string, number> = sonnees): boolean {
  const avant = vues.get(cle);
  if (avant !== undefined && maintenant - avant < ECART_DES_ALERTES_MS) return false;
  if (vues.size > 200) {
    for (const [k, quand] of vues) if (maintenant - quand >= ECART_DES_ALERTES_MS) vues.delete(k);
  }
  vues.set(cle, maintenant);
  return true;
}

export function contenuDeLAlerte(erreur: ErreurAEnregistrer, version: string): string {
  const lignes = [
    `🚨 **Imani Quizz ${version}** — panne du serveur`,
    `**Où :** ${erreur.ou.slice(0, 200)}`,
    `**Quoi :** ${erreur.message.slice(0, 1_200)}`,
    erreur.digest ? `**Réf. :** ${erreur.digest.slice(0, 60)}` : null,
    "Le détail est dans Debug › Système.",
  ];
  return lignes.filter(Boolean).join("\n").slice(0, 1_900);
}

/** Envoie l'alerte si le webhook est posé et que cette panne n'a pas sonné depuis une heure. Ne lève jamais. */
export async function alerterDiscord(erreur: ErreurAEnregistrer, cle: string, version: string): Promise<void> {
  const webhook = process.env.ALERTE_DISCORD_WEBHOOK;
  if (!webhook || !doitAlerter(cle, Date.now())) return;
  await envoyerSurDiscord(webhook, contenuDeLAlerte(erreur, version));
}

/** L'envoi brut, partagé avec le bouton « Tester l'alerte » du debug. Rend vrai si Discord a accepté. */
export async function envoyerSurDiscord(webhook: string, contenu: string): Promise<boolean> {
  try {
    const r = await fetch(webhook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ content: contenu, allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(4_000),
    });
    return r.ok;
  } catch {
    return false;
  }
}
