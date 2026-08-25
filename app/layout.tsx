import type { Metadata } from "next";
import { Geist, Geist_Mono, Modak } from "next/font/google";
import { GamepadNavigator } from "@/components/gamepad/gamepad-navigator";
import { PauseMenu } from "@/components/ui/pause-menu";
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
// referment, ce dont dépendent les cartons-titres du duel. Trop étroite pour
// du texte courant : réservée aux titres candy.
const modak = Modak({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400"],
});

export const metadata: Metadata = {
  title: "Tricky Quiz",
  description: "Duel de quiz en temps réel",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`dark ${geistSans.variable} ${geistMono.variable} ${modak.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <GamepadNavigator />
        <SystemBar />
        <PauseMenu />
        {children}
      </body>
    </html>
  );
}
