"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import Link from "next/link";
import { Modale } from "@/components/ui/modale";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { FigureDuJoueur } from "@/components/figure/figure";
import { playerName } from "@/lib/duel/display";
import type { EtatDePartie, JoueurVu } from "@/lib/multi/etat";
import type { LigneDeClassement } from "@/lib/multi/scoring";
import { type IssueAuTelephone, issueAuTelephone } from "@/lib/multi/ecran-tele";
import { graineDe } from "@/lib/multi/ordre-des-tuiles";
import { REACTIONS } from "@/lib/figure/emotes";
import { estBot } from "@/lib/multi/bots";
import { CRANS } from "@/lib/multi/reglages-du-salon";
import { BOTS_DU_SALON } from "@/components/multi/tuiles-du-salon";
import { copierLeLienDInvitation } from "@/components/quiz/duel-menu";
import { usePiegeAFocus } from "@/lib/a11y/piege-a-focus";

/**
 * Les pièces de l'écran télé (lib/multi/ecran-tele.ts) : le QR code du salon,
 * la table vue de loin pendant la question, et ce que montre le téléphone
 * quand c'est la télé qu'il faut regarder.
 */

/** L'adresse que le QR code donne : le lien d'invitation, sur l'hôte de la télé. */
export function lienDInvitation(origine: string, code: string): string {
  return `${origine.replace(/\/$/, "")}/rejoindre/${encodeURIComponent(code)}`;
}

/**
 * Le QR code qui fait asseoir un téléphone à la table.
 *
 * Tiré de l'adresse où la télé est ouverte : en local, ouvrir la télé par
 * l'adresse du réseau (192.168…) et non par localhost, que le téléphone ne
 * joindrait pas.
 */
export function QrDeLaTable({
  code,
  chef,
  onQuitter,
}: {
  code: string;
  /** Qui tient la télécommande. */
  chef?: string | null;
  /** Revenir à un écran par personne — l'hôte se rassoit à la table. */
  onQuitter?: () => void;
}) {
  const m = useT().multi.tele;
  // L'adresse n'existe qu'au navigateur : tout arrive ensemble, une fois le dessin prêt.
  const [qr, setQr] = useState<{ lien: string; svg: string | null } | null>(null);
  useEffect(() => {
    const l = lienDInvitation(window.location.origin, code);
    let vivant = true;
    QRCode.toString(l, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#1a1033", light: "#ffffff" } })
      .then((svg) => vivant && setQr({ lien: l, svg }))
      .catch(() => vivant && setQr({ lien: l, svg: null }));
    return () => {
      vivant = false;
    };
  }, [code]);
  const lien = qr?.lien ?? null;
  const svg = qr?.svg ?? null;
  const affiche = lien?.replace(/^https?:\/\//, "") ?? "";
  const [enGrand, setEnGrand] = useState(false);
  // Stable : la télé se redessine à chaque sondage, et la fenêtre en grand
  // ne doit pas se réabonner (ni reprendre le focus) à chaque fois.
  const fermerLeGrand = useCallback(() => setEnGrand(false), []);
  const [copie, setCopie] = useState<"ok" | "refus" | null>(null);
  useEffect(() => {
    if (!copie) return;
    const t = window.setTimeout(() => setCopie(null), 2200);
    return () => window.clearTimeout(t);
  }, [copie]);
  return (
    <>
    <section
      data-qr-de-la-table=""
      aria-label={m.rejoindre}
      className="ui-arrivee candy-card flex flex-wrap items-center justify-center gap-6 p-5 sm:flex-nowrap sm:justify-start sm:p-6"
    >
      {/* Un clic sur le QR code l'agrandit, comme son bouton. */}
      <button
        type="button"
        data-qr-cliquable=""
        disabled={!svg}
        onClick={() => setEnGrand(true)}
        aria-label={m.agrandirLeQr}
        title={m.agrandirLeQr}
        className="size-44 shrink-0 cursor-zoom-in overflow-hidden rounded-2xl border-[3px] border-foreground/15 bg-white p-2 transition-transform hover:scale-[1.03] focus-visible:scale-[1.03] sm:size-52"
      >
        <span
          className="block size-full [&_svg]:size-full"
          // Le SVG vient de la bibliothèque, tiré de notre propre adresse : rien d'étranger n'y entre.
          dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
          role="img"
          aria-label={lien ?? ""}
        />
      </button>
      <div className="flex min-w-0 flex-col gap-2 text-center sm:text-left">
        <h2 className="candy-title text-4xl leading-[0.9]" style={{ color: "var(--candy-gold)" }}>
          📱 {m.rejoindre}
        </h2>
        <p className="text-sm font-bold text-muted-foreground">{m.scanne}</p>
        <p data-lien-d-invitation={lien ?? ""} className="break-all font-mono text-lg font-black">
          {affiche}
        </p>
        {chef && (
          <p data-chef-de-table={chef} className="text-sm font-black" style={{ color: "var(--candy-p1)" }}>
            {m.chefDeTable(playerName(chef))}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
          {svg && (
            <button
              type="button"
              data-qr-en-grand=""
              onClick={() => setEnGrand(true)}
              className="candy-btn bg-card px-4 py-2 text-sm"
            >
              {m.agrandirLeQr}
            </button>
          )}
          <button
            type="button"
            data-copier-le-lien=""
            onClick={async () => setCopie((await copierLeLienDInvitation(code)) ? "ok" : "refus")}
            className="candy-btn bg-card px-4 py-2 text-sm"
          >
            {copie === "ok" ? m.lienCopie : m.copierLeLien}
          </button>
          {onQuitter && (
            <button
              type="button"
              data-quitter-le-mode-tele=""
              onClick={onQuitter}
              className="px-2 py-2 text-xs font-black text-muted-foreground underline-offset-4 hover:underline"
            >
              {m.quitterLeModeTele}
            </button>
          )}
        </div>
        {copie === "refus" && (
          <p role="status" className="text-xs font-bold text-muted-foreground">
            {m.copieRefusee}
          </p>
        )}
      </div>
      <TutoDeLaTele />
    </section>
    {enGrand && svg && <QrEnGrand svg={svg} lien={affiche} onFermer={fermerLeGrand} />}
    </>
  );
}

/**
 * L'invitation au mode télé, au salon d'une partie rapide (Tony, 22 décembre
 * 2026 : un cran « Écran » perdu parmi les réglages « ne donne pas envie de
 * cliquer pour tester »). Une carte à elle, au-dessus de la table : une télé,
 * des téléphones autour, une phrase, un bouton.
 */
export function InvitationALaTele({ onEssayer }: { onEssayer: () => void }) {
  const m = useT().multi.tele;
  return (
    <section
      data-invitation-a-la-tele=""
      aria-label={m.modeTele}
      className="ui-arrivee candy-card tele-invitation flex flex-wrap items-center gap-x-6 gap-y-3 p-4 max-sm:flex-col max-sm:items-stretch sm:flex-nowrap sm:px-6"
    >
      <div aria-hidden="true" className="tele-invitation__dessin relative hidden h-16 w-28 shrink-0 sm:block">
        <span className="tele-invitation__ecran absolute left-1/2 top-0 -translate-x-1/2 text-5xl leading-none">📺</span>
        <span className="tele-invitation__tel tele-invitation__tel--g absolute bottom-0 left-0 text-2xl leading-none">📱</span>
        <span className="tele-invitation__tel tele-invitation__tel--d absolute bottom-0 right-0 text-2xl leading-none">📱</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="candy-title text-3xl leading-none" style={{ color: "var(--candy-gold)" }}>
          {m.modeTele}
        </h2>
        <p className="text-sm font-bold text-muted-foreground">{m.modeTeleAccroche}</p>
      </div>
      <button
        type="button"
        data-passer-en-mode-tele=""
        onClick={onEssayer}
        className="candy-btn shrink-0 px-5 py-2.5 text-base text-[var(--candy-ink)]"
        style={{ background: "var(--candy-gold)", borderColor: "color-mix(in srgb, var(--candy-gold) 60%, black)" }}
      >
        {m.passerEnModeTele}
      </button>
    </section>
  );
}

/**
 * Le QR code sur tout l'écran (Tony, 22 décembre 2026) : vu du fond d'un
 * salon, le petit carré du salon ne se scanne pas. Il prend la plus grande
 * place qui tienne, l'adresse dessous ; un toucher, un clic ou Échap le
 * referme. Rendu dans `body` : la carte du salon porte une animation
 * d'arrivée (`transform`), qui enfermerait un `fixed` dans ses bords.
 */
function QrEnGrand({ svg, lien, onFermer }: { svg: string; lien: string; onFermer: () => void }) {
  const m = useT().multi.tele;
  const boite = useRef<HTMLDivElement>(null);
  usePiegeAFocus(boite, true);
  // Échap et B referment, comme toute fenêtre du jeu.
  useEffect(() => {
    const touche = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onFermer();
    };
    window.addEventListener("keydown", touche);
    window.addEventListener("duel:fermer", onFermer);
    return () => {
      window.removeEventListener("keydown", touche);
      window.removeEventListener("duel:fermer", onFermer);
    };
  }, [onFermer]);
  return createPortal(
    <div
      ref={boite}
      role="dialog"
      aria-modal="true"
      aria-label={m.rejoindre}
      data-qr-plein-ecran=""
      onClick={onFermer}
      className="fixed inset-0 z-[80] flex cursor-pointer flex-col items-center justify-center gap-[2.5vh] bg-black/90 p-[3vh]"
    >
      <h2 className="candy-title text-center text-[min(6vh,8vw)] leading-none" style={{ color: "var(--candy-gold)" }}>
        📱 {m.rejoindre}
      </h2>
      <div
        className="aspect-square w-[min(68vh,88vw)] overflow-hidden rounded-[3vh] bg-white p-[2vh] shadow-2xl [&_svg]:size-full"
        dangerouslySetInnerHTML={{ __html: svg }}
        role="img"
        aria-label={lien}
      />
      <p className="break-all text-center font-mono text-[min(3.6vh,5vw)] font-black text-white">{lien}</p>
      <p className="text-center text-sm font-bold text-white/70">{m.toucherPourFermer}</p>
      <button type="button" autoFocus data-gamepad-default="" onClick={onFermer} className="candy-btn bg-card px-5 py-2 text-sm">
        {m.fermerLeQr}
      </button>
    </div>,
    document.body,
  );
}

/**
 * Le tuto de la télé : quatre gestes, un à la fois, en boucle — un quart
 * d'heure de règles tenu en quinze secondes, pendant que la table s'assied.
 * Tout en CSS (`.tele-tuto`, globals.css) : rien ne tourne en JavaScript, et
 * le mouvement réduit les montre tous, immobiles.
 */
function TutoDeLaTele() {
  const m = useT().multi.tele;
  return (
    <div data-tuto-de-la-tele="" className="tele-tuto w-full sm:ml-auto sm:w-64" aria-label={m.tutoTitre}>
      <p className="mb-2 text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">{m.tutoTitre}</p>
      <ol className="flex flex-col gap-1.5">
        {m.tuto.map((etape, i) => (
          <li key={etape.texte} className="tele-tuto__etape flex items-center gap-3 rounded-2xl px-3 py-2 text-base font-black">
            <span aria-hidden="true" className="tele-tuto__emoji text-3xl">
              {etape.emoji}
            </span>
            <span>
              <span className="mr-1.5 text-muted-foreground">{i + 1}.</span>
              {etape.texte}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/**
 * La table, vue de loin : une grande figure par joueur, et où il en est — sans
 * rien dire de sa réponse. C'est ce que la télé montre au-dessus de la
 * question, à la place du bandeau de pastilles qu'on lit de près.
 */
export function TableDeLaTele({ joueurs, onSortir }: { joueurs: JoueurVu[]; /** Demande à faire sortir un téléphone parti. */ onSortir: (username: string) => void }) {
  const m = useT().multi;
  const presents = joueurs.filter((j) => !j.abandonne);
  const engages = presents.filter((j) => j.aMise).length;
  return (
    <div className="flex flex-col items-end gap-2">
      <ul className="flex flex-wrap items-end justify-end gap-3" aria-label={m.partie.laTable}>
        {joueurs.map((j) => {
          const etat = j.abandonne ? m.partie.etat.quitte : j.aMise ? m.partie.etat.termine : j.aRepondu ? m.partie.etat.evalue : m.partie.etat.reflechit;
          return (
            <li
              key={j.username}
              data-joueur-tele={j.username}
              data-engage={j.aMise ? "" : undefined}
              aria-label={`${playerName(j.username)} ${etat}`}
              className={`relative flex w-16 flex-col items-center gap-1 transition ${j.abandonne ? "opacity-30" : ""}`}
            >
              {!j.abandonne && !estBot(j.username) && (
                <button
                  type="button"
                  data-sortir-de-la-tele={j.username}
                  onClick={() => onSortir(j.username)}
                  aria-label={m.tele.retirer(playerName(j.username))}
                  title={m.tele.retirer(playerName(j.username))}
                  className="absolute -right-1 -top-1 z-10 grid size-6 place-items-center rounded-full border-2 border-border bg-card text-xs font-black opacity-50 hover:opacity-100 focus-visible:opacity-100"
                >
                  ✕
                </button>
              )}
              <span
                className={`relative grid size-14 place-items-center rounded-full border-[4px] bg-card text-3xl transition ${j.aMise ? "scale-110" : ""}`}
                style={{ borderColor: j.aMise ? "var(--candy-win)" : j.aRepondu ? "var(--candy-p1)" : "var(--border)" }}
              >
                <FigureDuJoueur avatar={j.avatar} joueur={j.username} className="size-[1.3em]" vivante={!j.abandonne} />
                {j.aMise && (
                  <span aria-hidden="true" className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-emerald-500 text-xs font-black text-white">
                    ✓
                  </span>
                )}
              </span>
              <span className="w-full truncate text-center text-xs font-black">{playerName(j.username)}</span>
            </li>
          );
        })}
      </ul>
      <p className="text-sm font-black text-muted-foreground" data-ont-repondu={engages}>
        {m.tele.ontRepondu(engages, presents.length)}
      </p>
    </div>
  );
}

/**
 * Sur la télécommande, sous la question : qui l'on attend encore, et de quoi
 * le faire sortir. Un téléphone éteint retenait la table jusqu'au bout du
 * chrono et de ses 45 secondes de grâce, à chaque question.
 */
export function FaireSortir({ attendus, onSortir }: { attendus: JoueurVu[]; onSortir: (username: string) => void }) {
  const m = useT().multi.tele;
  if (attendus.length === 0) return null;
  return (
    <section data-faire-sortir="" className="mx-auto -mt-8 flex w-full max-w-5xl flex-col items-center gap-2 px-4 pb-8 text-center">
      <p className="text-xs font-bold text-muted-foreground">{m.telephoneParti}</p>
      <div className="flex flex-wrap justify-center gap-2">
        {attendus.map((j) => (
          <button key={j.username} type="button" data-sortir={j.username} onClick={() => onSortir(j.username)} className="candy-btn bg-card px-4 py-2 text-sm">
            {m.retirer(playerName(j.username))}
          </button>
        ))}
      </div>
    </section>
  );
}

/** On ne revient pas dans la partie dont on est sorti : le geste se confirme, et dit ce qu'il coûte. */
export function ConfirmerLaSortie({
  cible,
  arreteLaPartie,
  onSortir,
  onFermer,
}: {
  cible: string | null;
  arreteLaPartie: boolean;
  onSortir: (username: string) => void;
  onFermer: () => void;
}) {
  const m = useT().multi.tele;
  return (
    <Modale titre={cible ? m.sortirTitre(playerName(cible)) : ""} ouverte={cible !== null} onFermer={onFermer}>
      <p className="mb-5 font-bold text-muted-foreground">{arreteLaPartie ? m.sortirArrete : m.sortirNote}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          data-confirmer-la-sortie=""
          onClick={() => cible && onSortir(cible)}
          className="candy-btn px-5 py-2.5 text-[var(--candy-ink)]"
          style={{ background: "var(--candy-lose)" }}
        >
          {m.sortirOui}
        </button>
        <button type="button" data-gamepad-default="" onClick={onFermer} className="candy-btn bg-card px-5 py-2.5">
          {m.sortirNon}
        </button>
      </div>
    </Modale>
  );
}

/** Le téléphone qu'on a fait sortir : ce n'est pas une panne, et le lien du salon le ramène. */
export function SortiDeLaTable({ code, enJeu }: { code: string; enJeu: boolean }) {
  const m = useT().multi.tele;
  return (
    <div data-sorti-de-la-table="" className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="candy-title text-5xl leading-[0.95]" style={{ color: "var(--candy-gold)" }}>
        {m.sortiTitre}
      </h1>
      <p className="text-lg font-bold text-muted-foreground">{enJeu ? m.sortiEnJeu : m.sortiAuSalon}</p>
      <Link
        href={`/rejoindre/${encodeURIComponent(code)}`}
        prefetch={false}
        className="candy-btn px-6 py-4 text-lg text-[var(--candy-ink)]"
        style={{ background: "var(--candy-gold)" }}
      >
        {enJeu ? m.attendreLaSuivante : m.revenirALaTable}
      </Link>
    </div>
  );
}

/**
 * Le téléphone, quand il n'a rien à jouer : au salon avant le lancement, et
 * pendant le projecteur. Sa figure, son nom, et la télé à regarder.
 */
export function ManetteEnAttente({
  moi,
  titre,
  texte,
  joueurs,
  onChangerFigure,
  children,
}: {
  moi: JoueurVu | undefined;
  titre: string;
  texte: string;
  joueurs?: JoueurVu[];
  onChangerFigure?: () => void;
  /** Ce que le téléphone propose en plus : la télécommande, le résultat, les réactions. */
  children?: ReactNode;
}) {
  const m = useT().multi;
  // Avec une télécommande ou un résultat dessous, l'en-tête se fait petit : tout doit tenir au pouce.
  const compact = !!children;
  return (
    <div
      data-manette-en-attente=""
      className={`relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col items-center gap-5 px-5 text-center ${
        compact ? "justify-start pb-10 pt-20" : "justify-center py-16"
      }`}
    >
      {moi && (
        <span
          className={`grid place-items-center rounded-full border-[5px] bg-card ${compact ? "size-20 text-5xl" : "size-32 text-7xl"}`}
          style={{ borderColor: "var(--candy-gold)" }}
        >
          <FigureDuJoueur avatar={moi.avatar} joueur={moi.username} className="size-[1.2em]" vivante />
        </span>
      )}
      {moi && <p className="text-xl font-black">{playerName(moi.username)}</p>}
      <h1 className={`candy-title leading-[0.9] ${compact ? "text-4xl" : "text-5xl"}`} style={{ color: "var(--candy-gold)" }}>
        {titre}
      </h1>
      {texte && <p className="duel-pulse text-lg font-black text-muted-foreground">{texte}</p>}
      {children}
      {onChangerFigure && (
        <button type="button" onClick={onChangerFigure} className="candy-btn bg-card px-6 py-3 text-base">
          {m.tele.changerFigure}
        </button>
      )}
      {joueurs && joueurs.length > 0 && (
        <ul className="flex flex-wrap justify-center gap-2" aria-label={m.partie.laTable}>
          {joueurs.map((j) => (
            <li key={j.username} className="flex items-center gap-1.5 rounded-full border-[3px] border-foreground/15 bg-card px-3 py-1 text-sm font-black">
              <FigureDuJoueur avatar={j.avatar} joueur={j.username} className="size-[1.2em]" />
              {playerName(j.username)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Garder l'écran allumé pendant la partie, celui des téléphones comme celui
 * de la télé.
 *
 * Pendant le projecteur, on regarde la télé, pas son téléphone : au bout de
 * trente secondes il se mettait en veille, et au réveil c'était l'écran
 * verrouillé en pleine question. Le navigateur rend le verrou quand la page
 * passe en arrière-plan : on le reprend en revenant.
 */
export function useEcranAllume(actif: boolean) {
  useEffect(() => {
    if (!actif || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let verrou: WakeLockSentinel | null = null;
    let vivant = true;
    const prendre = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock
        .request("screen")
        .then((v) => {
          if (vivant) verrou = v;
          else void v.release();
        })
        .catch(() => {});
    };
    prendre();
    document.addEventListener("visibilitychange", prendre);
    return () => {
      vivant = false;
      document.removeEventListener("visibilitychange", prendre);
      void verrou?.release().catch(() => {});
    };
  }, [actif]);
}

/** Une rangée de crans, en gros : on règle au pouce. */
function Crans<T extends number>({
  nom,
  options,
  valeur,
  libelle,
  onChoisir,
}: {
  nom: string;
  options: readonly T[];
  valeur: T;
  libelle?: (v: T) => string;
  onChoisir: (v: T) => void;
}) {
  return (
    <fieldset className="flex w-full flex-col gap-1.5">
      <legend className="mb-1 text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">{nom}</legend>
      <div role="radiogroup" aria-label={nom} className="grid grid-flow-col gap-2">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={o === valeur}
            onClick={() => o !== valeur && onChoisir(o)}
            className="candy-btn px-2 py-3 text-lg"
            style={o === valeur ? { background: "var(--candy-p1)", color: "var(--candy-ink)" } : { background: "var(--card)" }}
          >
            {libelle ? libelle(o) : o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * La télécommande, sur le téléphone du chef de table (chefDeTable) : régler
 * et lancer la partie sans se lever jusqu'à la souris de la télé.
 */
export function Telecommande({
  etat,
  onReglages,
  onBots,
  onLancer,
}: {
  etat: EtatDePartie;
  onReglages: (r: { count?: number; timerSeconds?: number }) => void;
  onBots: (n: number) => void;
  onLancer: () => void;
}) {
  const m = useT().multi.tele;
  const presents = etat.joueurs.filter((j) => !j.abandonne);
  const bots = presents.filter((j) => estBot(j.username)).length;
  const assez = presents.length >= 2;
  return (
    <section data-telecommande="" className="candy-card flex w-full flex-col gap-4 p-4 text-left">
      <div>
        <h2 className="text-xl font-black" style={{ color: "var(--candy-p1)" }}>
          {m.telecommande}
        </h2>
        <p className="text-sm text-muted-foreground">{m.telecommandeNote}</p>
      </div>
      <Crans nom={useT().multi.partie.questions} options={CRANS.questions} valeur={etat.totalQuestions} onChoisir={(v) => onReglages({ count: v })} />
      <Crans nom={m.temps} options={CRANS.temps} valeur={etat.timerSeconds} libelle={m.secondes} onChoisir={(v) => onReglages({ timerSeconds: v })} />
      <Crans nom={m.bots} options={BOTS_DU_SALON.multi} valeur={bots as (typeof BOTS_DU_SALON.multi)[number]} onChoisir={onBots} />
      <button
        type="button"
        data-lancer-depuis-le-telephone=""
        disabled={!assez}
        onClick={onLancer}
        className="candy-btn mt-1 px-6 py-4 text-xl text-[var(--candy-ink)] disabled:opacity-50"
        style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
      >
        {m.lancer}
      </button>
      {!assez && <p className="text-center text-sm font-bold text-muted-foreground">{m.deuxAuMoins}</p>}
    </section>
  );
}

/** Écrites en entier : le test des styles cherche chaque classe dans le code. */
const CLASSE_DE_L_ISSUE: Record<IssueAuTelephone, string> = {
  victoire: "fin-au-telephone--victoire",
  "victoire-partagee": "fin-au-telephone--victoire-partagee",
  podium: "",
  milieu: "",
  derniere: "fin-au-telephone--derniere",
};

/**
 * La fin, au téléphone (Tony, 22 décembre 2026) : le classement entier est
 * sur la télé ; le téléphone dit seulement comment ça s'est fini pour moi —
 * victoire, podium, dernière place —, en grand, avec ma figure et un mot
 * pour la suite. La phrase est tirée de la partie : la même à chaque
 * rafraîchissement, une autre à la partie suivante.
 */
export function FinAuTelephone({
  classement,
  username,
  avatar,
  partieId,
}: {
  classement: LigneDeClassement[];
  username: string;
  avatar: string | null;
  partieId: string;
}) {
  const m = useT().multi.tele.fin;
  const moi = classement.find((l) => l.username === username);
  if (!moi) return null;
  const n = classement.length;
  const issue = issueAuTelephone(moi.rang, classement.map((l) => l.rang));
  const phrases = m.phrases[issue];
  const phrase = phrases[graineDe(partieId + username) % phrases.length];
  const titre =
    issue === "victoire"
      ? m.victoire
      : issue === "victoire-partagee"
        ? m.victoirePartagee
        : issue === "podium"
          ? m.podium(moi.rang)
          : issue === "derniere"
            ? m.derniere
            : m.milieu(moi.rang, n);
  const couleur = issue.startsWith("victoire") ? "var(--candy-gold)" : issue === "podium" ? "var(--candy-p1)" : "var(--foreground)";
  return (
    <section data-fin-au-telephone={issue} className={`fin-au-telephone ${CLASSE_DE_L_ISSUE[issue]} flex w-full flex-col items-center gap-3 text-center`}>
      <div className="fin-au-telephone__figure relative">
        <FigureDuJoueur avatar={avatar} joueur={username} vivante className="size-28" />
      </div>
      <h1 className="candy-title text-5xl leading-[0.95]" style={{ color: couleur }}>
        {titre}
      </h1>
      <p className="max-w-xs text-lg font-black">{phrase}</p>
    </section>
  );
}

/** Les réactions, au pouce : elles s'affichent sur la télé, au-dessus de ma figure. */
export function PaveDEmotes({ onEmote }: { onEmote: (emote: string) => void }) {
  const m = useT().multi.tele;
  return (
    <section data-pave-d-emotes="" className="flex w-full flex-col gap-2">
      <p className="text-xs font-black uppercase tracking-[0.18em] text-muted-foreground">{m.reagis}</p>
      <div className="grid grid-cols-5 gap-2">
        {REACTIONS.map((e) => (
          <button
            key={e.texte}
            type="button"
            aria-label={e.nom}
            title={e.nom}
            onClick={() => onEmote(e.texte)}
            className="candy-btn aspect-square bg-card text-2xl font-black active:scale-90"
          >
            {e.texte}
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * Les réactions de la table, sur la télé : celles que les téléphones envoient,
 * au-dessus de la figure de chacun. En bas de l'écran, par-dessus la question
 * comme par-dessus le projecteur — c'est le seul endroit libre dans les deux.
 */
export function EmotesDeLaTable({ joueurs }: { joueurs: JoueurVu[] }) {
  const actifs = joueurs.filter((j) => j.emote && !j.abandonne);
  if (actifs.length === 0) return null;
  return (
    <ul aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-[300] flex flex-wrap justify-center gap-6">
      {actifs.map((j) => (
        <li key={`${j.username}-${j.emote}`} data-emote-a-la-tele={j.username} className="tele-emote flex flex-col items-center gap-1">
          <span className="rounded-3xl border-[4px] border-[var(--candy-ink)] bg-white px-4 py-2 text-5xl font-black leading-none text-[var(--candy-ink)] shadow-lg">
            {j.emote}
          </span>
          <span className="flex items-center gap-2 rounded-full bg-card px-3 py-1 text-lg font-black shadow">
            <FigureDuJoueur avatar={j.avatar} joueur={j.username} className="size-8" vivante />
            {playerName(j.username)}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Le classement final cède son pied à « Rejouer » devant une télé. */
export function PiedDeLaTele({
  peutRejouer,
  chef,
  onRejouer,
}: {
  peutRejouer: boolean;
  chef: string | null;
  onRejouer: () => void;
}) {
  const m = useT().multi.tele;
  if (!peutRejouer) {
    return <p className="text-center font-bold text-muted-foreground">{m.rejouerAttente(chef ? playerName(chef) : m.laTele)}</p>;
  }
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        data-rejouer-a-la-tele=""
        data-gamepad-default=""
        onClick={onRejouer}
        className="candy-btn px-8 py-4 text-xl text-[var(--candy-ink)]"
        style={{ background: "var(--candy-win)", borderColor: "var(--candy-win-deep)" }}
      >
        {m.rejouer}
      </button>
      <p className="text-sm font-bold text-muted-foreground">{m.rejouerNote}</p>
    </div>
  );
}

