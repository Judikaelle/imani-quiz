import { getSessionUsername } from "@/lib/auth/session";

/**
 * Le point de chute des erreurs du navigateur.
 *
 * Elles ne vont pas en base : le journal de l'hébergeur suffit à savoir qu'une
 * chose casse et chez qui, et une table de plus demanderait une migration en
 * production pour un besoin qu'on ne sait pas encore mesurer. Une ligne par
 * erreur, en JSON, cherchable dans `vercel logs`.
 *
 * Réservé aux sessions ouvertes : sans cette garde, c'est une adresse publique
 * qui écrit dans les journaux de qui veut.
 */
export async function POST(request: Request) {
  const username = await getSessionUsername();
  if (!username) return new Response(null, { status: 401 });

  let corps: unknown;
  try {
    corps = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }
  if (typeof corps !== "object" || corps === null) return new Response(null, { status: 400 });

  const { message, ou, pile, digest } = corps as Record<string, unknown>;
  if (typeof message !== "string" || typeof ou !== "string") return new Response(null, { status: 400 });

  // Une seule ligne, sur la sortie d'erreur : c'est ce que l'hébergeur
  // remonte, et le JSON se cherche mieux qu'une phrase.
  console.error(
    JSON.stringify({
      type: "erreur-client",
      quand: new Date().toISOString(),
      qui: username,
      ou: ou.slice(0, 120),
      message: message.slice(0, 500),
      digest: typeof digest === "string" ? digest.slice(0, 120) : undefined,
      pile: typeof pile === "string" ? pile.slice(0, 2000) : undefined,
      agent: request.headers.get("user-agent")?.slice(0, 200),
    }),
  );

  return new Response(null, { status: 204 });
}
