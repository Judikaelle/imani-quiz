import { OuvertureDuSalon } from "@/components/multi/ouverture-du-salon";

/**
 * Battle Royale : un salon s'ouvre, réglé comme le précédent — voir
 * components/multi/ouverture-du-salon.tsx. L'écran de configuration qui
 * vivait ici s'est fondu dans le salon le 30 octobre 2026.
 */
export default function RoyalePage() {
  return <OuvertureDuSalon quoi="royale" />;
}
