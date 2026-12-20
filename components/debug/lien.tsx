import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * Le lien du panneau : il ne précharge rien.
 *
 * Par défaut, Next précharge chaque lien visible. Ici toutes les adresses
 * mènent à /debug, la page la plus chère du site : le 20 décembre 2026, une
 * seule ouverture en lançait une douzaine d'autres, à cinq secondes de calcul
 * chacune, quand l'offre gratuite de Vercel en donne quatre heures par mois.
 */
export default function Link(props: Omit<ComponentProps<typeof NextLink>, "prefetch">) {
  return <NextLink {...props} prefetch={false} />;
}
