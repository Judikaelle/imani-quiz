import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * Les adresses du duel, retiré le 4 octobre 2026 : on joue à deux dans le
   * Multijoueur. Statistiques et Mes erreurs ont quitté son préfixe, et un
   * marque-page doit y mener encore. Le reste mène au Multijoueur — en
   * redirection temporaire, pour ne pas fermer l'adresse à jamais dans les
   * navigateurs.
   */
  async redirects() {
    return [
      { source: "/duel/stats", destination: "/statistiques", permanent: true },
      { source: "/duel/erreurs", destination: "/erreurs", permanent: true },
      { source: "/duel/:reste*", destination: "/multi", permanent: false },
    ];
  },
};

export default nextConfig;
