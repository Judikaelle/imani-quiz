"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useT } from "@/components/i18n/fournisseur-de-langue";
import { FigureDuJoueur } from "@/components/figure/figure";
import { playerName } from "@/lib/duel/display";
import type { JoueurVu } from "@/lib/multi/etat";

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
export function QrDeLaTable({ code }: { code: string }) {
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
  return (
    <section
      data-qr-de-la-table=""
      aria-label={m.rejoindre}
      className="ui-arrivee candy-card flex flex-wrap items-center justify-center gap-6 p-5 sm:flex-nowrap sm:justify-start sm:p-6"
    >
      <div
        className="size-44 shrink-0 overflow-hidden rounded-2xl border-[3px] border-foreground/15 bg-white p-2 sm:size-52 [&_svg]:size-full"
        // Le SVG vient de la bibliothèque, tiré de notre propre adresse : rien d'étranger n'y entre.
        dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
        role="img"
        aria-label={lien ?? ""}
      />
      <div className="flex min-w-0 flex-col gap-2 text-center sm:text-left">
        <h2 className="candy-title text-4xl leading-[0.9]" style={{ color: "var(--candy-gold)" }}>
          📱 {m.rejoindre}
        </h2>
        <p className="text-sm font-bold text-muted-foreground">{m.scanne}</p>
        <p data-lien-d-invitation={lien ?? ""} className="break-all font-mono text-lg font-black">
          {affiche}
        </p>
      </div>
    </section>
  );
}

/**
 * La table, vue de loin : une grande figure par joueur, et où il en est — sans
 * rien dire de sa réponse. C'est ce que la télé montre au-dessus de la
 * question, à la place du bandeau de pastilles qu'on lit de près.
 */
export function TableDeLaTele({ joueurs }: { joueurs: JoueurVu[] }) {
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
              className={`flex w-16 flex-col items-center gap-1 transition ${j.abandonne ? "opacity-30" : ""}`}
            >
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
 * Le téléphone, quand il n'a rien à jouer : au salon avant le lancement, et
 * pendant le projecteur. Sa figure, son nom, et la télé à regarder.
 */
export function ManetteEnAttente({
  moi,
  titre,
  texte,
  joueurs,
  onChangerFigure,
}: {
  moi: JoueurVu | undefined;
  titre: string;
  texte: string;
  joueurs?: JoueurVu[];
  onChangerFigure?: () => void;
}) {
  const m = useT().multi;
  return (
    <div data-manette-en-attente="" className="relative z-10 mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      {moi && (
        <span className="grid size-32 place-items-center rounded-full border-[5px] bg-card text-7xl" style={{ borderColor: "var(--candy-gold)" }}>
          <FigureDuJoueur avatar={moi.avatar} joueur={moi.username} className="size-[1.2em]" vivante />
        </span>
      )}
      {moi && <p className="text-xl font-black">{playerName(moi.username)}</p>}
      <h1 className="candy-title text-5xl leading-[0.9]" style={{ color: "var(--candy-gold)" }}>
        {titre}
      </h1>
      <p className="duel-pulse text-lg font-black text-muted-foreground">{texte}</p>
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
