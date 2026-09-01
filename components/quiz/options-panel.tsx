"use client";

import { useEffect, useId, useState } from "react";
import { logout } from "@/app/login/actions";
import { GamepadDiagnostic } from "@/components/quiz/gamepad-diagnostic";
import { registerAdjustable } from "@/lib/gamepad/adjustable-registry";
import { AVATARS, avatarEmoji } from "@/lib/duel/avatars";
import { toggleFullscreen, useIsFullscreen } from "@/lib/fullscreen";
import {
  readAvatar,
  readFxEnabled,
  readFxVolume,
  readHideCode,
  readTempo,
  TEMPOS,
  writeTempo,
  readMusicVolume,
  writeFxEnabled,
  writeAvatar,
  writeFxVolume,
  writeHideCode,
  writeMusicVolume,
} from "@/lib/settings";

/** Interrupteur à bascule — le même objet quel que soit le réglage qu'il porte. */
function Toggle({
  on,
  onChange,
  label,
  hint,
  icon,
  tone,
}: {
  on: boolean;
  onChange: () => void;
  label: string;
  hint: string;
  icon: string;
  tone: string;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={on}
      className="candy-card flex w-full items-center gap-4 px-6 py-5 text-left transition-colors"
      style={{ borderColor: on ? tone : undefined }}
    >
      <span className="text-3xl leading-none">{icon}</span>
      <span className="flex-1">
        <span className="block text-lg font-black">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <span
        className="flex h-11 w-[4.5rem] shrink-0 items-center rounded-full border-[3px] p-1 transition-colors"
        style={{ borderColor: on ? tone : "var(--border)", background: on ? `color-mix(in srgb, ${tone} 22%, transparent)` : "var(--accent)" }}
      >
        <span
          className="size-7 rounded-full transition-transform"
          style={{ background: on ? tone : "var(--muted-foreground)", transform: on ? "translateX(1.75rem)" : "none" }}
        />
      </span>
    </button>
  );
}

/** Même pas que les curseurs de la barre de jeu, pour que la manette réagisse pareil partout. */
const VOLUME_STEP = 0.1;

function Slider({
  value,
  onChange,
  label,
  icon,
  tone,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  label: string;
  icon: string;
  tone: string;
  disabled?: boolean;
}) {
  // Sans cet enregistrement, les gâchettes ne feraient rien ici — alors que
  // l'encart Manette, sur ce même écran, annonce qu'elles règlent un curseur.
  const adjustId = useId();
  useEffect(
    () => registerAdjustable(adjustId, (delta) => onChange(Math.min(1, Math.max(0.05, value + delta * VOLUME_STEP)))),
    [adjustId, onChange, value],
  );

  return (
    <div style={{ opacity: disabled ? 0.45 : 1 }}>
      <div className="mb-3 flex items-center gap-3">
        <span className="text-xl leading-none">{icon}</span>
        <span className="text-sm font-bold">{label}</span>
        <span className="ml-auto text-xs font-black text-muted-foreground">{Math.round(value * 100)}&nbsp;%</span>
      </div>
      <input
        type="range"
        min={0.05}
        max={1}
        step={0.05}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        data-adjust-id={adjustId}
        // accent-color natif, comme les curseurs de la barre de jeu : le même
        // objet d'un écran à l'autre, plutôt qu'un pouce redessiné ici seul.
        className="h-1.5 w-full cursor-pointer disabled:cursor-default"
        style={{ accentColor: tone }}
      />
    </div>
  );
}

export function OptionsPanel({ playerName, isDemo }: { playerName: string; isDemo: boolean }) {
  const fullscreen = useIsFullscreen();
  // Lus une fois au montage : localStorage reste la source de vérité entre
  // deux visites, et rien d'autre ne les modifie pendant qu'on est ici.
  const [musicVolume, setMusicVolume] = useState(readMusicVolume);
  const [fxEnabled, setFxEnabled] = useState(readFxEnabled);
  const [fxVolume, setFxVolume] = useState(readFxVolume);
  const [hideCode, setHideCode] = useState(readHideCode);
  const [tempo, setTempo] = useState(readTempo);
  const [avatar, setAvatar] = useState(readAvatar);

  const changeMusic = (v: number) => { setMusicVolume(v); writeMusicVolume(v); };
  const changeFxVolume = (v: number) => { setFxVolume(v); writeFxVolume(v); };
  const toggleFx = () => setFxEnabled((prev) => { writeFxEnabled(!prev); return !prev; });
  const toggleHideCode = () => setHideCode((prev) => { writeHideCode(!prev); return !prev; });
  const pickAvatar = (id: string) => { setAvatar(id); writeAvatar(id); };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-6">
        <Toggle
          on={fullscreen}
          onChange={toggleFullscreen}
          icon="🖥️"
          tone="var(--candy-gold)"
          label="Plein écran"
          hint="Masque le navigateur. F11 fait la même chose de son côté, sans que la page le sache."
        />

        <Toggle
          on={hideCode}
          onChange={toggleHideCode}
          icon="📺"
          tone="var(--candy-magic)"
          label="Masquer le code du salon"
          hint="Pour diffuser sa partie : le code reste copiable, mais n'est plus lisible à l'écran."
        />

        {/* Le rythme du projecteur. Réglage d'appareil, comme le son : les deux
            écrans partagent le départ de chaque carte, pas la vitesse à
            laquelle ils la déroulent. */}
        <div className="candy-card p-6">
          <p className="text-lg font-black">Rythme du reveal</p>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">
            À quelle vitesse le projecteur déroule ses temps. La dixième question n&apos;a plus besoin du même
            suspense que la première.
          </p>
          <div className="flex flex-wrap gap-2">
            {TEMPOS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTempo(t.id);
                  writeTempo(t.id);
                }}
                aria-pressed={tempo === t.id}
                className="candy-btn px-5 py-2.5 text-sm"
                style={
                  tempo === t.id
                    ? { background: "var(--candy-gold)", borderColor: "var(--candy-p1-deep)", color: "var(--candy-ink)" }
                    : { background: "var(--card)", borderColor: "var(--border)" }
                }
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="candy-card p-6">
          <p className="mb-5 text-lg font-black">Son</p>
          <div className="flex flex-col gap-6">
            <Slider value={musicVolume} onChange={changeMusic} icon="🎵" label="Musique" tone="var(--candy-magic)" />
            <Slider
              value={fxVolume}
              onChange={changeFxVolume}
              icon="🔔"
              label="Bruitages"
              tone="var(--candy-p1)"
              disabled={!fxEnabled}
            />
            <button
              type="button"
              onClick={toggleFx}
              aria-pressed={!fxEnabled}
              className="candy-btn self-start px-5 py-2.5 text-sm"
              style={{ background: "var(--card)", borderColor: "var(--border)" }}
            >
              {fxEnabled ? "Couper les bruitages" : "Activer les bruitages"}
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <div className="candy-card p-6">
          <div className="mb-5 flex items-center gap-4">
            <span className="text-3xl leading-none">🎮</span>
            <span>
              <span className="block text-lg font-black">Manette</span>
              <span className="block text-xs text-muted-foreground">Branchée, elle prend la main sans réglage.</span>
            </span>
          </div>
          <dl className="text-sm">
            {[
              ["Croix directionnelle", "Se déplacer"],
              ["A", "Valider, ou entrer dans un réglage"],
              ["◀ ▶ en réglage", "Changer la valeur"],
              ["B", "Retour, ou sortir du réglage"],
              ["Start", "Menu de pause"],
            ].map(([key, action]) => (
              <div key={key} className="flex justify-between border-b border-border py-2.5 last:border-0">
                <dt className="text-muted-foreground">{key}</dt>
                <dd className="font-bold">{action}</dd>
              </div>
            ))}
          </dl>
          {/* Les navigateurs ne révèlent une manette qu'après un appui, et
              seulement si la page a le focus : branchée avant l'ouverture du
              jeu, elle reste invisible tant qu'on n'a rien pressé. Le dire ici
              évite le réflexe de débrancher pour « réveiller » la manette. */}
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            Manette non détectée ? Clique une fois dans la fenêtre, puis appuie sur un bouton : les navigateurs
            n&apos;en révèlent l&apos;existence qu&apos;à ce moment-là. Inutile de la débrancher.
          </p>
          <GamepadDiagnostic />
        </div>

        <div className="candy-card flex flex-1 flex-col p-6">
          <p className="mb-5 text-lg font-black">Compte</p>
          <div className="mb-6 flex items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-full text-2xl" style={{ background: "var(--candy-p1)" }}>
              {avatarEmoji(avatar)}
            </span>
            <span>
              <span className="block text-lg font-black">{playerName}</span>
              <span className="block text-xs text-muted-foreground">
                {isDemo ? "Compte de démonstration" : "Compte personnel"}
              </span>
            </span>
          </div>
          {/* La figure vit par partie, choisie dans le salon : ceci n'est que
              celle qu'on y proposera d'emblée. L'écran affichait jusqu'ici un
              renard écrit en dur, qui se faisait passer pour un vrai choix. */}
          <p className="mb-2 text-xs text-muted-foreground">Figure proposée dans le salon</p>
          <div className="mb-6 flex flex-wrap gap-1.5">
            {AVATARS.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => pickAvatar(a.id)}
                aria-pressed={avatar === a.id}
                aria-label={a.label}
                title={a.label}
                className="flex size-10 items-center justify-center rounded-xl border-[3px] text-xl transition-transform hover:-translate-y-0.5"
                style={{
                  borderColor: avatar === a.id ? "var(--candy-gold)" : "var(--border)",
                  background: avatar === a.id ? "var(--card)" : "transparent",
                }}
              >
                {a.emoji}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => logout()}
            className="candy-btn mt-auto self-start px-5 py-2.5 text-sm"
            style={{ background: "transparent", borderColor: "var(--border)", boxShadow: "none", color: "var(--muted-foreground)" }}
          >
            🚪 Se déconnecter
          </button>
        </div>
      </div>
    </div>
  );
}
