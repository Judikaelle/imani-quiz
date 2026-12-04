import { NextResponse } from "next/server";
import { VERSION } from "@/lib/changelog";
import { santeDesBases } from "@/lib/surveillance/donnees";

/**
 * Le site répond-il ? Ce qu'un service de surveillance externe interroge
 * toutes les cinq minutes (UptimeRobot, Better Stack…).
 *
 * Publique, et hors du proxy : un tel service n'a pas de session. Elle ne dit
 * donc rien d'autre que ce qu'il faut pour sonner : la version servie, et si
 * chacune des deux bases répond, avec son aller-retour. 503 si l'une se tait.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const sante = await santeDesBases();
  return NextResponse.json(
    { ok: sante.ok, version: VERSION, region: sante.region, jeu: sante.jeu, questions: sante.questions },
    { status: sante.ok ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}
