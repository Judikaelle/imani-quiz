import { BoutonDeRetour } from "@/components/retours/bouton-de-retour";
import { getSessionUsername } from "@/lib/auth/session";
import type { Metadata } from "next";
import Script from "next/script";
import { Atkinson_Hyperlegible, Geist, Geist_Mono, Modak } from "next/font/google";
import localFont from "next/font/local";
import { AnnonceDeSignalement } from "@/components/signalement/annonce-de-signalement";
import { BrouilleurReseau } from "@/components/debug/brouilleur-reseau";
import { PlancheDeStickers } from "@/components/stickers/planche";
import { GamepadNavigator } from "@/components/gamepad/gamepad-navigator";
import { AppliqueApparence } from "@/components/ui/applique-apparence";
import { AppliqueArrivee } from "@/components/ui/applique-arrivee";
import { feuilleDApparence, scriptDApparence } from "@/lib/apparence";
import { ARRIVEES, ATTRIBUT_ARRIVEE } from "@/lib/arrivee";
import { SETTINGS_KEYS } from "@/lib/settings";
import { PauseMenu } from "@/components/ui/pause-menu";
import { RapporteurErreurs } from "@/components/ui/rapporteur-erreurs";
import { RouteAnnouncer } from "@/components/ui/route-announcer";
import { CONTENU_ID } from "@/lib/nav/routes";
import { Signature } from "@/components/ui/signature";
import { FournisseurDeLangue } from "@/components/i18n/fournisseur-de-langue";
import { langueDeLaRequete, traductions } from "@/lib/i18n/serveur";
import { LANGUES, type Langue } from "@/lib/i18n/langues";
import { ADRESSE_DU_SITE, estHoteDAdministration } from "@/lib/seo/public";
import { VERSION } from "@/lib/changelog";
import { headers } from "next/headers";
import { SystemBar } from "@/components/ui/system-bar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Des lettres littéralement gonflées, contreformes minuscules — la seule
// candidate qui supporte un contour de 4 px sans que ses contreformes se
// referment, ce dont dépendent les stickers-titres du duel. Trop étroite pour
// du texte courant : réservée aux titres candy.
const modak = Modak({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400"],
});

// La police très lisible des Options (voir POLICE_LISIBLE, lib/apparence.ts).
// Sans préchargement : seule sa déclaration part avec chaque page, et le
// navigateur ne télécharge ses fichiers que si le réglage la fait employer.
// La variable est écrite en toutes lettres — next/font n'accepte que des
// littéraux — et lib/apparence.test.ts vérifie qu'elle reste celle que la
// feuille lit.
const atkinson = Atkinson_Hyperlegible({
  variable: "--font-lisible",
  subsets: ["latin"],
  weight: ["400", "700"],
  preload: false,
});

// Luciole, l'autre police lisible (voir POLICE_LUCIOLE, lib/apparence.ts) :
// ni chez Google Fonts ni en paquet, ses fichiers sont dans app/fonts/.
// Licence CC BY 4.0, créditée sur la page Accessibilité.
const luciole = localFont({
  src: [
    { path: "./fonts/Luciole-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Luciole-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-luciole",
  preload: false,
});

/** La forme qu'Open Graph attend : langue et pays. */
const LOCALE_OG: Record<Langue, string> = { fr: "fr_FR", en: "en_US", es: "es_ES" };

/**
 * Ce que lisent les moteurs de recherche, les IA et les aperçus de liens.
 *
 * Une seule adresse fait foi, imaniquiz.co : les liens relatifs des
 * métadonnées (canonique, versions par langue, image d'aperçu) s'y
 * résolvent, même servis depuis tricky-quiz.vercel.app.
 */
export async function generateMetadata(): Promise<Metadata> {
  const [t, langue] = await Promise.all([traductions(), langueDeLaRequete()]);
  return {
    metadataBase: new URL(ADRESSE_DU_SITE),
    applicationName: t.meta.titre,
    title: { default: t.meta.titreComplet, template: `%s · ${t.meta.titre}` },
    description: t.meta.description,
    openGraph: {
      type: "website",
      siteName: t.meta.titre,
      locale: LOCALE_OG[langue],
      alternateLocale: LANGUES.filter((l) => l !== langue).map((l) => LOCALE_OG[l]),
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [langue, username, entetes] = await Promise.all([langueDeLaRequete(), getSessionUsername(), headers()]);
  return (
    // `suppressHydrationWarning` : le script ci-dessous pose l'attribut de
    // l'animation d'arrivée avant l'hydratation, que le serveur ne connaît pas.
    <html
      lang={langue}
      className={`dark ${geistSans.variable} ${geistMono.variable} ${modak.variable} ${atkinson.variable} ${luciole.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <FournisseurDeLangue langue={langue}>
        {/* L'animation d'arrivée choisie dans Options (lib/arrivee.ts), posée
            avant que la page ne s'affiche : sinon la première arrivée
            jouerait celle par défaut. */}
        <Script id="arrivee" strategy="beforeInteractive">
          {`try{var a=localStorage.getItem(${JSON.stringify(SETTINGS_KEYS.arrivee)});if(${JSON.stringify(ARRIVEES.map((x) => x.id))}.indexOf(a)>=0)document.documentElement.setAttribute(${JSON.stringify(ATTRIBUT_ARRIVEE)},a)}catch{}`}
        </Script>
        {/* Le fond, la touche de couleur et le décor choisis dans Options
            (lib/apparence.ts) : les palettes, puis le choix, posé avant la
            première image — sans quoi un fond clair s'ouvrirait sur un éclair
            violet. */}
        <style dangerouslySetInnerHTML={{ __html: feuilleDApparence() }} />
        <Script id="apparence" strategy="beforeInteractive">
          {scriptDApparence()}
        </Script>
        <AppliqueArrivee />
        <AppliqueApparence />
        <GamepadNavigator />
        <SystemBar />
        <Signature version={estHoteDAdministration(entetes.get("host")) ? VERSION : null} />
        <BoutonDeRetour signe={!!username} />
        <PauseMenu />
        {/* Le drapeau d'une question se lève depuis n'importe quel écran de
            jeu : l'annonce est montée ici, une fois, et survit au bouton qui
            disparaît avec sa question. */}
        <AnnonceDeSignalement />
        <RouteAnnouncer />
        {/* Ce qu'aucune limite de rendu n'attrape : les erreurs de
            gestionnaires et les promesses non gérées. */}
        <RapporteurErreurs />
        <BrouilleurReseau />
        <PlancheDeStickers />
        {/* Le repère principal, et la cible du focus au changement d'écran.
            tabIndex={-1} le rend focalisable par programme sans l'insérer
            dans l'ordre de tabulation. */}
        <main id={CONTENU_ID} tabIndex={-1} className="flex min-h-full flex-1 flex-col outline-none">
          {children}
        </main>
        </FournisseurDeLangue>
      </body>
    </html>
  );
}
