import type { MetadataRoute } from "next";
import { fr } from "@/lib/i18n/fr";

/** Le jeu installable comme une application, et son nom pour les moteurs. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: fr.meta.titre,
    short_name: fr.meta.titre,
    description: fr.meta.description,
    lang: "fr",
    start_url: "/",
    display: "standalone",
    background_color: "#1a0e2e",
    theme_color: "#1a0e2e",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
