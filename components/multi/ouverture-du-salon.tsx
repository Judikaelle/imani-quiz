"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { creerPartieAction } from "@/app/multi/actions";
import { creerPartieMatchAction } from "@/app/multi/match/actions";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { LoadingScreen } from "@/components/ui/loading-screen";
import { lireReglagesDeLaRoyale, lireReglagesDuMultijoueur } from "@/lib/multi/derniers-reglages";
import { NAV_BACK } from "@/lib/nav/transition";

/**
 * Ouvrir un salon, tout de suite — ce que sont devenus /multi, /multi/match et
 * /royale.
 *
 * La configuration et le salon faisaient deux écrans, avec deux « Lancer la
 * partie » d'affilée ; contre des bots, cinq clics et quatre écrans. Pierre,
 * le 30 octobre 2026, a retenu la maquette A : le salon devient l'écran
 * unique, et tout s'y règle. Ces adresses ouvrent donc un salon, réglé comme
 * le précédent (lib/multi/derniers-reglages.ts), et y mènent.
 *
 * Côté navigateur, et non dans la page serveur : un lien vers /multi peut se
 * précharger, et une page qui ouvre un salon à chaque préchargement en
 * sèmerait partout. `replace` : revenir en arrière ne rouvre pas un salon de
 * plus — le salon remonte à Jouer (lib/nav/routes.ts).
 */
export type SalonAOuvrir = "multi" | "playoffs" | "royale";

type Ouvert = { ou: string } | { refus: string };

async function ouvrir(quoi: SalonAOuvrir, sansMatiere = false): Promise<Ouvert> {
  if (quoi === "royale") {
    const r = lireReglagesDeLaRoyale();
    const cree = await creerPartieAction({ mode: "royale", timerSeconds: r.temps, viesInitiales: r.vies, bots: r.bots, theme: sansMatiere ? null : r.theme });
    return "refus" in cree ? cree : { ou: `/royale/${cree.id}` };
  }
  const r = lireReglagesDuMultijoueur();
  const format = quoi === "playoffs" && r.format === "rapide" ? 3 : r.format;
  if (format === "rapide") {
    const cree = await creerPartieAction({ count: r.questions, timerSeconds: r.temps, bots: r.bots, theme: sansMatiere ? null : r.theme });
    return "refus" in cree ? cree : { ou: `/multi/${cree.id}` };
  }
  const cree = await creerPartieMatchAction({
    maxRounds: format,
    roundQuestions: r.questionsParManche,
    timerSeconds: r.temps,
    bots: r.bots,
    themeMode: sansMatiere ? "all" : r.themeMode,
    themes: sansMatiere ? undefined : r.themes,
  });
  return "refus" in cree ? cree : { ou: `/multi/match/${cree.id}` };
}

export function OuvertureDuSalon({ quoi }: { quoi: SalonAOuvrir }) {
  const router = useRouter();
  const m = useT().multi.ouverture;
  const [refus, setRefus] = useState<string | null>(null);
  // Une seule fois, même quand React monte l'effet deux fois en développement.
  const parti = useRef(false);

  useEffect(() => {
    if (parti.current) return;
    parti.current = true;
    // Une matière gardée qui n'a plus de questions — retirée du corpus depuis :
    // on rouvre sur toutes plutôt que de rester à la porte.
    ouvrir(quoi)
      .catch(() => ouvrir(quoi, true))
      .then((o) => ("refus" in o ? setRefus(o.refus) : router.replace(o.ou)))
      .catch(() => setRefus(m.echec));
  }, [quoi, router, m]);

  if (refus) {
    return (
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="text-lg font-black">{m.refus[refus] ?? refus}</p>
        <Link href="/jouer" transitionTypes={[NAV_BACK]} className="candy-btn bg-card px-5 py-2.5 text-sm">
          {m.retour}
        </Link>
      </div>
    );
  }
  return <LoadingScreen label={m.chargement} />;
}
