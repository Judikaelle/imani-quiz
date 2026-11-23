"use client";

import { useEffect, useRef } from "react";
import { sonnerEmote } from "@/lib/figure/sons-d-emotes";
import { mouvementReduit } from "@/lib/a11y/mouvement";

/**
 * Chaque emote a son animation : des particules sur une toile posée au-dessus
 * de l'écran — confettis pour 🎉, « HA » pour 😂, flammes, larmes, étoiles…
 * Repris tel quel du Labo de la trappe (14 octobre 2026), où Tony les avait
 * demandées.
 *
 * La toile ne sait rien de la partie : elle reçoit, pour chaque joueur, l'emote
 * qu'il montre, et lance l'effet — et son son, lib/figure/sons-d-emotes — quand
 * elle CHANGE. Le son ne dépend pas du mouvement réduit : il passe même quand
 * les particules se taisent. Elle retrouve la figure par
 * `[data-figure] [data-boite]`, la boîte que la trappe mesure déjà. La boucle
 * d'animation ne tourne que tant qu'il reste des particules.
 */

type Particule = {
  k: "rect" | "flamme" | "texte" | "goutte" | "trait" | "etincelle" | "etoile" | "nuage";
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  g?: number;
  age: number;
  life: number;
  rot: number;
  vr?: number;
  s?: number;
  w?: number;
  h?: number;
  c?: string;
  t?: string;
  a?: number;
  d0?: number;
  v?: number;
  ondule?: number;
  retard?: number;
};

const COUL = ["#ffc63d", "#ff5fa8", "#1fb8dc", "#a46bff", "#2fbf71"];
const alea = (a: number, b: number) => a + Math.random() * (b - a);
const unDe = <T,>(t: readonly T[]) => t[Math.floor(Math.random() * t.length)];

function effet(e: string, x: number, y: number): Particule[] {
  const parts: Particule[] = [];
  const ajouter = (n: number, f: (i: number) => Omit<Particule, "age" | "rot"> & { rot?: number }) => {
    for (let i = 0; i < n; i++) parts.push({ age: 0, rot: 0, ...f(i) });
  };
  if (e === "🎉" || e === "Bravo !")
    ajouter(46, () => ({ k: "rect", x, y, vx: alea(-260, 260), vy: alea(-520, -180), g: 900, life: alea(1.3, 2), rot: alea(0, 6), vr: alea(-12, 12), w: alea(6, 11), h: alea(3, 6), c: unDe(COUL) }));
  else if (e === "🔥" || e === "Allez !")
    ajouter(26, () => ({ k: "flamme", x: x + alea(-26, 26), y: y + alea(0, 20), vx: alea(-20, 20), vy: alea(-190, -90), life: alea(0.6, 1.1), s: alea(7, 14) }));
  else if (e === "😂") {
    ajouter(5, (i) => ({ k: "texte", t: "HA", x: x + (i - 2) * 22, y, vx: (i - 2) * 30, vy: alea(-260, -180), g: 380, life: 1.4, s: 20, c: "#ffc63d", rot: alea(-0.3, 0.3) }));
    ajouter(8, (i) => ({ k: "goutte", x: x + (i % 2 ? 18 : -18), y: y - 8, vx: (i % 2 ? 1 : -1) * alea(80, 160), vy: alea(-160, -60), g: 700, life: 1, s: 5, c: "#9fe4ff" }));
  } else if (e === "😱") ajouter(12, (i) => ({ k: "trait", x, y, a: (i / 12) * Math.PI * 2, d0: 26, v: 220, life: 0.6, c: "#ffffff" }));
  else if (e === "😎" || e === "Facile !")
    ajouter(9, () => ({ k: "etincelle", x: x + alea(-50, 50), y: y + alea(-50, 20), vx: 0, vy: alea(-30, -10), life: alea(0.8, 1.4), s: alea(8, 15), c: "#ffffff" }));
  else if (e === "🤔" || e === "Hmm…")
    ajouter(3, (i) => ({ k: "texte", t: "?", x: x + (i - 1) * 26, y, vx: 0, vy: -60 - i * 10, life: 1.8, s: 26 + i * 4, c: "#a46bff", ondule: i * 2, retard: i * 0.25 }));
  else if (e === "👏" || e === "Bien joué !")
    ajouter(16, (i) => ({ k: "etoile", x, y, vx: Math.cos((i / 16) * 6.28) * alea(140, 240), vy: Math.sin((i / 16) * 6.28) * alea(140, 240) - 60, g: 260, life: 1, s: alea(7, 11), c: i % 2 ? "#ffc63d" : "#ffffff", vr: alea(-6, 6) }));
  else if (e === "GG")
    ajouter(9, (i) => ({ k: "etoile", x: x + (i - 4) * 12, y, vx: (i - 4) * 28, vy: alea(-320, -240), g: 420, life: 1.4, s: alea(9, 13), c: "#ffc63d", vr: alea(-5, 5) }));
  else if (e === "🙈")
    ajouter(7, () => ({ k: "texte", t: "♥", x: x + alea(-30, 30), y: y + alea(-10, 10), vx: alea(-30, 30), vy: alea(-110, -60), life: 1.4, s: alea(14, 22), c: "#ff5fa8", ondule: alea(0, 6) }));
  else if (e === "😭" || e === "Trop dur")
    ajouter(14, (i) => ({ k: "goutte", x: x + (i % 2 ? 16 : -16), y: y - 6, vx: (i % 2 ? 1 : -1) * alea(30, 90), vy: alea(-60, 20), g: 800, life: 1.2, s: 5, c: "#7fd4ff", retard: i * 0.07 }));
  else if (e === "Je le savais !") {
    ajouter(10, (i) => ({ k: "trait", x, y: y - 34, a: -Math.PI / 2 + ((i - 4.5) / 9) * 2.4, d0: 18, v: 120, life: 0.7, c: "#ffc63d" }));
    ajouter(1, () => ({ k: "texte", t: "!", x, y: y - 40, vx: 0, vy: -40, life: 1, s: 36, c: "#ffc63d" }));
  } else if (e === "Ouf !") {
    ajouter(4, (i) => ({ k: "goutte", x: x + (i % 2 ? 22 : -22), y: y - 14, vx: (i % 2 ? 1 : -1) * 60, vy: -120, g: 600, life: 0.9, s: 5, c: "#9fe4ff" }));
    ajouter(5, (i) => ({ k: "nuage", x: x + 30, y: y + (i - 2) * 6, vx: alea(120, 200), vy: alea(-10, 10), life: 0.8, s: alea(8, 12), c: "rgba(255,255,255,.7)" }));
  } else if (e === "Oups…")
    ajouter(9, () => ({ k: "nuage", x: x + alea(-12, 12), y: y + 20, vx: alea(-90, 90), vy: alea(-40, 0), life: 0.9, s: alea(10, 16), c: "rgba(200,190,215,.7)" }));
  return parts;
}

function etoile(c: CanvasRenderingContext2D, r: number) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.45 : r;
    c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath();
  c.fill();
}

function dessiner(c: CanvasRenderingContext2D, p: Particule) {
  const u = p.age / p.life;
  const s = p.s ?? 0;
  c.globalAlpha = Math.min(1, (1 - u) * 2.2);
  if (p.k === "rect") {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.fillStyle = p.c!;
    c.fillRect(-p.w! / 2, -p.h! / 2, p.w!, Math.max(1, p.h! * Math.abs(Math.cos(p.rot * 1.7))));
    c.restore();
  } else if (p.k === "flamme") {
    const t = s * (1 - u * 0.7);
    c.fillStyle = u < 0.35 ? "#fff3b0" : u < 0.7 ? "#ffc63d" : "#ff7a3d";
    c.beginPath();
    c.ellipse(p.x + Math.sin(p.age * 18) * 3, p.y, t * 0.6, t, 0, 0, 7);
    c.fill();
  } else if (p.k === "texte") {
    c.save();
    c.translate(p.x + (p.ondule !== undefined ? Math.sin(p.age * 5 + p.ondule) * 8 : 0), p.y);
    c.rotate(p.rot);
    c.font = `${s}px ${getComputedStyle(document.body).getPropertyValue("--font-display") || "sans-serif"}, sans-serif`;
    c.textAlign = "center";
    c.lineWidth = 4;
    c.strokeStyle = "#2b0f52";
    c.strokeText(p.t!, 0, 0);
    c.fillStyle = p.c!;
    c.fillText(p.t!, 0, 0);
    c.restore();
  } else if (p.k === "goutte") {
    c.fillStyle = p.c!;
    c.beginPath();
    c.ellipse(p.x, p.y, s * 0.7, s, Math.atan2(p.vy ?? 0, p.vx ?? 0) - Math.PI / 2, 0, 7);
    c.fill();
  } else if (p.k === "trait") {
    const d = p.d0! + p.v! * p.age;
    c.strokeStyle = p.c!;
    c.lineWidth = 4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(p.x + Math.cos(p.a!) * d, p.y + Math.sin(p.a!) * d);
    c.lineTo(p.x + Math.cos(p.a!) * (d + 14), p.y + Math.sin(p.a!) * (d + 14));
    c.stroke();
  } else if (p.k === "etincelle") {
    const t = s * Math.sin(u * Math.PI);
    c.fillStyle = p.c!;
    c.beginPath();
    c.moveTo(p.x, p.y - t);
    c.lineTo(p.x + t * 0.25, p.y - t * 0.25);
    c.lineTo(p.x + t, p.y);
    c.lineTo(p.x + t * 0.25, p.y + t * 0.25);
    c.lineTo(p.x, p.y + t);
    c.lineTo(p.x - t * 0.25, p.y + t * 0.25);
    c.lineTo(p.x - t, p.y);
    c.lineTo(p.x - t * 0.25, p.y - t * 0.25);
    c.closePath();
    c.fill();
  } else if (p.k === "etoile") {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    c.fillStyle = p.c!;
    etoile(c, s);
    c.restore();
  } else if (p.k === "nuage") {
    c.fillStyle = p.c!;
    c.beginPath();
    c.arc(p.x, p.y, s * (0.6 + u), 0, 7);
    c.fill();
  }
}

/** Le haut de la tête d'une figure affichée, en coordonnées de fenêtre — null si invisible. */
function teteDe(username: string): { x: number; y: number } | null {
  for (const el of document.querySelectorAll<HTMLElement>(`[data-figure="${CSS.escape(username)}"] [data-boite]`)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0) return { x: r.left + r.width / 2, y: r.top + r.height * 0.3 };
  }
  return null;
}

export function ParticulesDEmotes({
  emotes,
  monUsername,
}: {
  emotes: readonly (readonly [username: string, emote: string | null])[];
  /** La mienne sonne pleine ; celles des autres, plus bas. */
  monUsername: string;
}) {
  const toile = useRef<HTMLCanvasElement>(null);
  const parts = useRef<Particule[]>([]);
  const vues = useRef(new Map<string, string | null>());
  const boucle = useRef<number | null>(null);

  useEffect(() => () => {
    if (boucle.current !== null) cancelAnimationFrame(boucle.current);
  }, []);

  useEffect(() => {
    const calme = mouvementReduit();
    let nouvelles = false;
    for (const [qui, emote] of emotes) {
      const avant = vues.current.get(qui) ?? null;
      vues.current.set(qui, emote);
      if (!emote || emote === avant) continue;
      sonnerEmote(emote, qui === monUsername);
      if (calme) continue;
      const tete = teteDe(qui);
      if (!tete) continue;
      parts.current.push(...effet(emote, tete.x, tete.y - 4));
      nouvelles = true;
    }
    if (!nouvelles || boucle.current !== null) return;

    let avant: number | null = null;
    const tourner = (now: number) => {
      const can = toile.current;
      const c = can?.getContext("2d");
      if (!can || !c) {
        boucle.current = null;
        return;
      }
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (can.width !== Math.round(w * dpr) || can.height !== Math.round(h * dpr)) {
        can.width = Math.round(w * dpr);
        can.height = Math.round(h * dpr);
      }
      const dt = avant === null ? 0 : Math.min(0.05, (now - avant) / 1000);
      avant = now;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      const liste = parts.current;
      for (let i = liste.length - 1; i >= 0; i--) {
        const p = liste[i];
        if (p.retard && p.retard > 0) {
          p.retard -= dt;
          continue;
        }
        p.age += dt;
        if (p.age >= p.life) {
          liste.splice(i, 1);
          continue;
        }
        if (p.vx !== undefined && p.vy !== undefined) {
          p.vy += (p.g ?? 0) * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
        }
        p.rot += (p.vr ?? 0) * dt;
        dessiner(c, p);
      }
      c.globalAlpha = 1;
      boucle.current = liste.length > 0 ? requestAnimationFrame(tourner) : null;
      if (boucle.current === null) c.clearRect(0, 0, w, h);
    };
    boucle.current = requestAnimationFrame(tourner);
  }, [emotes, monUsername]);

  return <canvas ref={toile} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55] h-full w-full" />;
}
