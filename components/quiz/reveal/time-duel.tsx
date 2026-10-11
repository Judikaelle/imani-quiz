"use client";

import { useEffect, useState } from "react";
import { formatSeconds } from "@/components/quiz/reveal/format";
import { type Allure, allureDe, avancementSelon } from "@/lib/duel/allure";
import { REGLAGE_ACTIF, type ReglageApparence, type ReglageRythmes } from "@/lib/reveal/reglage";
import { FigureDuJoueur } from "@/components/figure/figure";

/**
 * La course des temps de réponse.
 *
 * C'était une frise : deux points posés sur un axe, et l'affaire était pliée
 * avant qu'on ait regardé. Ce sont maintenant deux couloirs. Les deux coureurs
 * partent ensemble et avancent sur l'axe du temps ; chacun s'arrête à
 * l'instant où son joueur a répondu, si bien que le premier arrêté est le plus
 * rapide. Rien n'est truqué : la position d'arrivée reste le vrai temps de
 * réponse, seule la façon d'y aller est mise en scène.
 *
 * Le coureur est l'avatar du joueur, et son chrono monte pendant qu'il avance.
 * C'est ce chrono qui a fait passer le mouvement d'images-clés CSS à un calcul
 * image par image : il lui faut la position à chaque instant, et non seulement
 * au départ et à l'arrivée.
 *
 * Le projecteur s'arrête ici quand les deux ont juste, parce que c'est le seul
 * cas où le chrono décide de quelque chose : le point de vitesse.
 */

/*
 * La durée de la course et son plancher vivaient ici, en dur. Ils sont dans le
 * profil — le Banc les règle — et ce qui reste est le repli, pour les appels
 * qui ne passent pas de réglage : le panneau des animations, les parcours.
 */

/** Le mouvement se coupe si l'on n'en veut pas : la course se pose alors à l'arrivée. */
function mouvementReduit(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Fait avancer un coureur, image par image, selon son allure.
 *
 * Le rendu ne dépend pas de l'horloge partagée du projecteur : celle-ci ne
 * bat que dix fois par seconde, ce qui suffit pour enchaîner des temps mais
 * ferait sauter un chrono qui monte. Les deux écrans restent d'accord parce
 * que le composant se monte au même temps de scénario des deux côtés, et que
 * l'allure est tirée de la question.
 */
function useAvancement(allure: Allure, dureeMs: number, imposeMs: number | null): number {
  const [t, setT] = useState(() => (mouvementReduit() ? 1 : 0));

  useEffect(() => {
    // Rien à faire courir quand la position est donnée : le rendu la lit.
    if (imposeMs !== null || mouvementReduit()) return;
    let image = 0;
    const debut = performance.now();
    const boucle = (maintenant: number) => {
      const avance = Math.min(1, (maintenant - debut) / dureeMs);
      setT(avance);
      if (avance < 1) image = requestAnimationFrame(boucle);
    };
    image = requestAnimationFrame(boucle);
    return () => cancelAnimationFrame(image);
  }, [dureeMs, imposeMs]);

  const avance = imposeMs === null ? t : Math.max(0, Math.min(1, imposeMs / dureeMs));
  return avancementSelon(allure, avance);
}

function Couloir({
  who,
  avatar,
  ms,
  span,
  color,
  dureeMs,
  imposeMs,
  allure,
  gagne,
}: {
  who: string;
  avatar: string | null;
  ms: number;
  span: number;
  color: string;
  dureeMs: number;
  /** La position dans la course, donnée par la frise du Banc. Absente, la course court seule. */
  imposeMs: number | null;
  allure: Allure;
  gagne: boolean;
}) {
  const p = useAvancement(allure, dureeMs, imposeMs);
  const arrive = p >= 1;
  // La position se lit sur l'axe des temps : la part du chemin, rapportée au
  // temps de réponse, rapporté lui-même au chrono de la question.
  const x = `${p * (ms / span) * 100}%`;

  return (
    <div className="duel-couloir h-4">
      <div className="duel-remplissage" style={{ width: x, background: color }} />
      <div className="duel-coureur" style={{ left: x }}>
        <span
          className={`absolute -top-3.5 -left-3.5 flex size-7 items-center justify-center rounded-full text-base ring-[3px] ring-background ${
            arrive ? "duel-arrivee" : "duel-foulee"
          }`}
          style={{ background: color }}
          title={who}
          aria-hidden="true"
        >
          <FigureDuJoueur avatar={avatar} joueur={who} className="size-[1.5em]" />
        </span>
        {/* Le chrono monte avec le coureur : c'est lui qui dit à quel moment
            de la question on est, et son arrêt est ce qu'on guette. */}
        <span
          className="absolute -top-2 left-4 whitespace-nowrap text-xs font-black tabular-nums"
          style={{ color, opacity: arrive ? 1 : 0.75 }}
        >
          {formatSeconds(p * ms)}
          {arrive && gagne && (
            <span className="ml-1" style={{ color: "var(--candy-gold)" }}>
              ⚡
            </span>
          )}
        </span>
      </div>
      <span className="sr-only">
        {who} a répondu en {formatSeconds(ms)}
      </span>
    </div>
  );
}

export function TimeDuel({
  myMs,
  theirMs,
  limitMs,
  me,
  them,
  avatarMien,
  avatarSien,
  vainqueur,
  graine = "",
  depuisMs = null,
  facteur = 1,
  apparence = REGLAGE_ACTIF.apparence,
  rythmes = REGLAGE_ACTIF.rythmes,
}: {
  myMs: number;
  theirMs: number;
  limitMs: number;
  me: string;
  them: string;
  avatarMien: string | null;
  avatarSien: string | null;
  /** Qui empoche le point de vitesse ; personne à égalité de temps. */
  vainqueur?: string | null;
  /** De quoi tirer les allures — l'identifiant de la question suffit. */
  graine?: string;
  /**
   * Depuis combien de temps la course est à l'écran, dans le temps du scénario.
   *
   * Absent en partie : la course part à son montage et se suffit d'une boucle
   * d'images — le chrono qui monte a besoin d'une position à chaque image, pas
   * seulement au départ et à l'arrivée.
   *
   * Donné au Banc, où le temps ne passe pas : on se place dessus. Sans lui,
   * tirer le curseur sur les quatre secondes de course ne montrait que
   * l'arrivée, dans la page même qui existe pour en régler la durée.
   */
  depuisMs?: number | null;
  /** La durée de la course et son plancher, réglés au profil. */
  rythmes?: ReglageRythmes;
  /** Le rythme du projecteur : la course dure ce que dure son temps. */
  facteur?: number;
  /**
   * Les teintes des deux joueurs, du profil en cours.
   *
   * Les deux couloirs étaient peints en dur : on pouvait changer sa couleur au
   * Banc et voir toute la scène suivre SAUF la course, qui restait sur
   * l'ancienne. Le panneau d'un bloc ne peut promettre une teinte que si le
   * bloc la lit.
   *
   * Facultative : le panneau Animations du debug monte cette course seule,
   * sans profil à lui donner.
   */
  apparence?: ReglageApparence;
}) {
  const span = Math.max(limitMs, myMs, theirMs, 1);
  const gap = Math.abs(myMs - theirMs);
  const premier = myMs <= theirMs ? me : them;
  const lent = Math.max(myMs, theirMs, 1);

  const couloirs = [
    { who: me, avatar: avatarMien, ms: myMs, color: apparence.couleurMien, graine: `${graine}|a` },
    { who: them, avatar: avatarSien, ms: theirMs, color: apparence.couleurSien, graine: `${graine}|b` },
  ];

  return (
    <div className="ui-arrivee candy-card px-7 py-2">
      <p className="mb-1.5 text-center text-[0.7rem] font-black uppercase tracking-[0.2em] text-muted-foreground">
        Qui a répondu le premier
      </p>

      <div className="flex flex-col gap-3.5">
        {couloirs.map((c) => (
          <Couloir
            key={c.who}
            who={c.who}
            avatar={c.avatar}
            ms={c.ms}
            span={span}
            color={c.color}
            // Le plus lent occupe toute la course ; l'autre s'arrête d'autant
            // plus tôt qu'il a répondu vite. C'est là qu'est le suspense : on
            // regarde qui va s'immobiliser en premier.
            dureeMs={Math.max(rythmes.courseMinMs * facteur, Math.round((rythmes.courseMs * facteur * c.ms) / lent))}
            imposeMs={depuisMs}
            allure={allureDe(c.graine)}
            gagne={vainqueur === c.who}
          />
        ))}
      </div>

      <p
        className="duel-pop mt-1.5 text-center text-base font-black"
        style={{ animationDelay: `${(rythmes.courseMs + 200) * facteur}ms` }}
      >
        {gap === 0 ? (
          <span className="text-muted-foreground">Le même temps au dixième — personne ne prend le point.</span>
        ) : (
          /* Le point de vitesse ne s'annonce plus ici.
             La course raconte le TEMPS ; le décompte, juste en dessous, existe
             pour dire d'où viennent les points — et il porte celui-ci comme
             les autres. L'annoncer deux fois, à deux endroits et sous deux
             formes, revenait à le compter deux fois pour qui lit vite. */
          <>⚡ {premier} a été plus rapide de {formatSeconds(gap)}</>
        )}
      </p>
    </div>
  );
}
