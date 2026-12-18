"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { amplitudeFor, useMasterVolume, useMusicVolume } from "@/lib/audio";
import { duckGain, ducking, onDuck } from "@/lib/duck";
import { melange } from "@/lib/quiz/melange";
import { themeSuivant } from "@/lib/quiz/theme-suivant";

/**
 * La musique d'une salle de duel : le thème du menu, puis les pistes de jeu.
 *
 * Elle vivait dans la salle elle-même — sept états, quatre effets et deux
 * éléments `<audio>` au milieu d'un composant qui gère déjà le sondage, le
 * chrono, les réponses, le projecteur et quatre écrans. Rien de tout cela ne
 * touche au duel : c'est un lecteur, et il se raisonne seul.
 *
 * Trois choses le rendent moins simple qu'il n'y paraît, et chacune a sa
 * raison :
 *
 * - **Les navigateurs refusent le son** tant qu'aucun geste n'a eu lieu sur la
 *   page. Le premier clic ou la première touche débloque, et relance les deux
 *   lecteurs — qui savent déjà lequel des deux doit sonner.
 * - **Le volume n'est pas une prop de `<audio>`** dans le typage DOM de React,
 *   bien que React le supporte à l'exécution : il se pose donc à la main, et
 *   se repose à l'arrivée d'une piste, dont l'élément ne se monte qu'alors.
 * - **La liste se rejoue dans un ordre tiré** à chaque fois qu'elle boucle,
 *   pour que deux parties d'affilée ne s'ouvrent pas sur la même chose.
 */

/** Le volume d'un lecteur : son réglage, et le creux du moment s'il y en a un. */
const volumeDuLecteur = (niveau: number) => Math.min(1, amplitudeFor(niveau) * duckGain());

export function MusiqueDuDuel({ auMenu }: { auMenu: boolean }) {
  const [pistes, setPistes] = useState<string[]>([]);
  /**
   * Le thème du menu, distinct du fond des questions : un morceau entier, puis
   * un autre tiré à sa fin (voir `themeSuivant`).
   */
  const [themesDuMenu, setThemesDuMenu] = useState<string[]>([]);
  const [themeDuMenu, setThemeDuMenu] = useState<string | null>(null);
  const [ordre, setOrdre] = useState<string[]>([]);
  const [rang, setRang] = useState(0);
  const [deverrouille, setDeverrouille] = useState(false);
  const lecteurDuMenu = useRef<HTMLAudioElement>(null);
  const lecteur = useRef<HTMLAudioElement>(null);

  // Les dosages viennent des Options ; le volume principal, de la barre
  // système. La salle ne porte plus ses propres curseurs.
  const niveau = useMusicVolume();
  const principal = useMasterVolume();
  // Lu par l'effet de lecture, qui ne doit pas se rejouer à chaque cran du
  // curseur : redémarrer une piste à chaque pas serait pire qu'un volume
  // brièvement faux.
  const niveauRef = useRef(niveau);
  useEffect(() => {
    niveauRef.current = niveau;
  }, [niveau]);

  // Sous un son de situation, la musique s'efface puis revient (lib/duck.ts) :
  // le volume des deux lecteurs suit le creux tant qu'il dure. Une minuterie et
  // non une image d'animation : celles-ci s'arrêtent dans un onglet caché, et la
  // musique y resterait basse jusqu'au retour du joueur.
  useEffect(() => {
    let minuterie = 0;
    const suivre = () => {
      const volume = volumeDuLecteur(niveauRef.current);
      for (const el of [lecteur.current, lecteurDuMenu.current]) if (el) el.volume = volume;
      minuterie = ducking() ? window.setTimeout(suivre, 16) : 0;
    };
    const off = onDuck(() => {
      if (!minuterie) suivre();
    });
    return () => {
      off();
      window.clearTimeout(minuterie);
    };
  }, []);

  useEffect(() => {
    fetch("/api/musique")
      .then((res) => (res.ok ? res.json() : { tracks: [] }))
      .then((data: { tracks?: string[]; menu?: string[] }) => {
        setPistes(data.tracks ?? []);
        const menu = data.menu ?? [];
        setThemesDuMenu(menu);
        setThemeDuMenu(themeSuivant(menu, null));
      })
      .catch(() => {
        // Pas de musique : le jeu se joue très bien sans.
      });
  }, []);

  // Dérivée du rendu plutôt que posée par un effet : un setState synchrone
  // dans un effet provoquerait un second rendu pour rien.
  const liste = ordre.length ? ordre : pistes;

  useEffect(() => {
    if (deverrouille) return;
    const ouvrir = () => setDeverrouille(true);
    window.addEventListener("pointerdown", ouvrir, { once: true });
    window.addEventListener("keydown", ouvrir, { once: true });
    return () => {
      window.removeEventListener("pointerdown", ouvrir);
      window.removeEventListener("keydown", ouvrir);
    };
  }, [deverrouille]);

  // On coupe en descendant le volume — principal ou musique — jusqu'au silence.
  const enMarche = amplitudeFor(niveau) > 0;

  useEffect(() => {
    if (lecteur.current) lecteur.current.volume = volumeDuLecteur(niveau);
  }, [niveau, principal, pistes]);

  useEffect(() => {
    const el = lecteur.current;
    if (!el) return;
    // Reposé ici, et encore à `loadeddata` : une piste démarre sur une source
    // qui vient d'être échangée, et ses premiers instants sortiraient sinon au
    // volume que l'élément portait — plein, en pratique.
    el.volume = volumeDuLecteur(niveauRef.current);
    if (enMarche && !auMenu) el.play().catch(() => {});
    else el.pause();
  }, [enMarche, rang, auMenu, deverrouille, niveau, principal]);

  // Le thème du menu s'arrête dès que la partie commence — sans quoi les deux
  // musiques se chevaucheraient, l'élément du menu survivant à son écran.
  useEffect(() => {
    const el = lecteurDuMenu.current;
    if (!el) return;
    el.volume = volumeDuLecteur(niveauRef.current);
    if (auMenu && enMarche) el.play().catch(() => {});
    else el.pause();
    // `themeDuMenu` : le thème tiré à la fin du précédent se lance ici.
  }, [auMenu, enMarche, deverrouille, niveau, principal, themeDuMenu]);

  const pisteSuivante = useCallback(() => {
    if (rang + 1 >= liste.length) {
      setOrdre(melange(pistes));
      setRang(0);
    } else {
      setRang((i) => i + 1);
    }
  }, [rang, liste.length, pistes]);

  return (
    <>
      {/* Les lecteurs, sans interface : les réglages sont dans les Options et
          dans la barre système, jamais posés au milieu de la partie. */}
      {/* Coupés, ils ne téléchargent rien : sous Firefox, une source posée
          pendant qu'une navigation démarre bloque le `load` de la page
          suivante (voir components/quiz/menu-music.tsx). */}
      {themeDuMenu && (
        <audio
          ref={lecteurDuMenu}
          src={themeDuMenu}
          loop={themesDuMenu.length < 2}
          preload={enMarche ? undefined : "none"}
          onLoadedData={(e) => {
            e.currentTarget.volume = volumeDuLecteur(niveauRef.current);
          }}
          onEnded={() => setThemeDuMenu((actuel) => themeSuivant(themesDuMenu, actuel))}
        />
      )}
      {(pistes.length > 0 || themeDuMenu) && (
        <audio
          ref={lecteur}
          src={liste[rang]}
          preload={enMarche ? undefined : "none"}
          onLoadedData={(e) => {
            e.currentTarget.volume = volumeDuLecteur(niveauRef.current);
          }}
          onEnded={pisteSuivante}
        />
      )}
    </>
  );
}
