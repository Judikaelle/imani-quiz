import { getSessionUsername } from "@/lib/auth/session";
import { getDuelDb } from "@/lib/duel/db";
import { enregistrerErreur } from "@/lib/erreurs/journal";
import { adresseDe, compterUnEssai, ERREURS_PAR_ADRESSE, limiteAtteinte } from "@/lib/securite/limites";

/**
 * Le point de chute des erreurs du navigateur.
 *
 * Deux destinations, pour deux usages. Le journal de l'hébergeur reçoit une
 * ligne JSON cherchable — c'est le filet quand c'est la base elle-même qui ne
 * répond plus. Et la table `app_error`, pour que l'onglet Système du mode
 * debug les montre : un journal qu'il faut penser à aller consulter ailleurs
 * ne se consulte pas.
 *
 * Réservé aux sessions ouvertes : sans cette garde, c'est une adresse publique
 * qui écrit dans les journaux de qui veut.
 */
export async function POST(request: Request) {
  const username = await getSessionUsername();
  if (!username) return new Response(null, { status: 401 });

  // Un navigateur pris dans une boucle d'erreurs — ou un script — coûtait
  // trois requêtes en base par appel, sans fin. Au-delà de la limite, on se
  // tait : le journal en a déjà assez pour comprendre.
  const adresse = adresseDe(request.headers);
  if (adresse) {
    const cle = `erreur:ip:${adresse}`;
    if (await limiteAtteinte(getDuelDb(), cle, ERREURS_PAR_ADRESSE)) return new Response(null, { status: 429 });
    await compterUnEssai(getDuelDb(), cle, ERREURS_PAR_ADRESSE);
  }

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

  await enregistrerErreur({
    username,
    ou: ou.slice(0, 120),
    message: message.slice(0, 500),
    digest: typeof digest === "string" ? digest.slice(0, 120) : undefined,
    pile: typeof pile === "string" ? pile.slice(0, 2000) : undefined,
    agent: request.headers.get("user-agent")?.slice(0, 200) ?? undefined,
  });

  return new Response(null, { status: 204 });
}
