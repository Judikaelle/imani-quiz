import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /**
   * L'écran télé s'essaie avec de vrais téléphones, et un téléphone en 4G ne
   * joint pas l'ordinateur : on ouvre alors un tunnel temporaire
   * (`cloudflared tunnel --url …`), dont l'adresse change à chaque fois. Le
   * serveur de développement refuse ses fichiers à tout autre hôte que le
   * sien — la page s'affichait sans jamais devenir jouable. Sans effet en
   * production. Voir lib/multi/ecran-tele.ts.
   */
  allowedDevOrigins: ["*.trycloudflare.com"],
  /**
   * Les adresses du duel, retiré le 4 octobre 2026 : on joue à deux dans le
   * Multijoueur. Statistiques et Mes erreurs ont quitté son préfixe, et un
   * marque-page doit y mener encore. Le reste mène au Multijoueur — en
   * redirection temporaire, pour ne pas fermer l'adresse à jamais dans les
   * navigateurs.
   *
   * Puis Statistiques et Mes erreurs sont devenues des onglets de l'Historique
   * (30 octobre 2026) : leurs anciennes adresses mènent à leur onglet. Et Mes
   * erreurs est devenu un filtre de l'onglet Questions (1er novembre 2026).
   */
  async redirects() {
    return [
      { source: "/statistiques", destination: "/historique/statistiques", permanent: true },
      { source: "/erreurs", destination: "/historique/questions?filtre=ratees", permanent: true },
      { source: "/historique/album", destination: "/historique", permanent: false },
      { source: "/historique/erreurs", destination: "/historique/questions?filtre=ratees", permanent: true },
      { source: "/duel/stats", destination: "/historique/statistiques", permanent: true },
      { source: "/duel/erreurs", destination: "/historique/questions?filtre=ratees", permanent: true },
      { source: "/duel/:reste*", destination: "/multi", permanent: false },
    ];
  },
};

export default nextConfig;
