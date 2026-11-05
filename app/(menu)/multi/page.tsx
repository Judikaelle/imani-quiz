import { OuvertureDuSalon } from "@/components/multi/ouverture-du-salon";

/**
 * Multijoueur : un salon s'ouvre, réglé comme le précédent — voir
 * components/multi/ouverture-du-salon.tsx. L'écran de configuration qui
 * vivait ici s'est fondu dans le salon le 30 octobre 2026 (la maquette A).
 */
export default function MultiPage() {
  return <OuvertureDuSalon quoi="multi" />;
}
