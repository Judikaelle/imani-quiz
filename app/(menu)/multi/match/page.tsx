import { OuvertureDuSalon } from "@/components/multi/ouverture-du-salon";

/**
 * Les Playoffs par leur adresse directe — « Nouveaux Playoffs », au bout d'un
 * match : un salon de Playoffs s'ouvre, au format du précédent. Voir
 * components/multi/ouverture-du-salon.tsx.
 */
export default function PlayoffsPage() {
  return <OuvertureDuSalon quoi="playoffs" />;
}
