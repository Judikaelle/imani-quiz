/**
 * The scoring tutorial's story, in English — see lib/i18n/fr/histoire-du-tuto.ts.
 *
 * HTML fragments, with the bold and the colours (`o`, `v`, `r`, `tt-o`…) part
 * of the sentence. The illustration questions follow the language, like the
 * Options preview question: they are part of the lesson, not the corpus.
 */
import type { Traduction } from "../types";

export const histoireDuTuto: NonNullable<NonNullable<Traduction["multi"]>["tuto"]>["histoire"] = {
  tonAvatar: "Your avatar",
  moi: "Me",
  toi: "You",
  decimal: (n: number) => n.toFixed(1),
  secondes: (s: number) => `${s} s`,
  principe: {
    carteSavoir: `<b>What you know counts. <span class="tt-o">What you think you know</span> does too.</b>`,
    salut: `Hi! Imani Quizz is a general-knowledge quiz, <b>in real time, against other players</b>. But it has <span class="o">a twist</span>.`,
    cartePropositions: `<b>Four choices. <span class="tt-o">Only one</span> is right.</b>`,
    propositions: "First, like in any quiz: you read the question and pick <b>your answer</b> from the choices.",
    carteConfiance: `<b>And you, <span class="tt-m">how sure are you</span>?</b>`,
    twist: `Then comes <span class="o">the twist</span>: you give your <b>confidence level</b>. How much do you believe in your answer?`,
    deA: (de: string, a: string) => `From "${de}" to "${a}": <b>you're the judge</b>, on every question.`,
    carteGain: `<b>You were dead sure… and you were <span class="tt-v">right</span></b><span class="tt-diapo-effet">Jackpot!</span>`,
    gain: `Your confidence was high, and your answer is <span class="v">right</span>? Nice: <span class="v">you win lots of points</span>.`,
    cartePerte: `<b>You were dead sure… and you were <span class="tt-r">wrong</span></b><span class="tt-diapo-effet">Ouch!</span>`,
    perte: `But if your answer is <span class="r">wrong</span>, that same confidence level <span class="r">costs you points</span>.`,
    carteHonnete: `<b>Be honest with <span class="tt-o">your confidence level</span>.</b><span class="tt-diapo-sous">Not with your ego.</span>`,
    honnete: `Your ego will whisper "Eyes closed!". The right confidence level is the one that matches <span class="o">what you really know</span>.`,
    suite: `Want to understand <b>how the points are worked out, in detail</b>? <span class="o">It's right over here!</span>`,
  },
  repondre: {
    enonce: "What is the capital of Australia?",
    choix: ["Sydney", "Canberra", "Melbourne", "Perth"],
    morale: (base: number) => `<b>Answering = ${base} points.</b><span>Right or wrong. It's your starting capital for the question.</span>`,
    tesPoints: "Your points",
    jeReponds: "I answer Canberra. Right or wrong? I don't know yet.",
    puceBase: (base: number) => `${base} base`,
    puceJuste: (juste: number) => `+${juste} right`,
    rienQuEnRepondant: (base: number) => `Just for answering: <b>${base} points</b>. Right or wrong, doesn't matter!`,
    capital: (base: number) =>
      `That's my <b>capital</b>. My confidence will make it <span class="v">grow</span>… or <span class="r">melt</span>. At worst, I lose these ${base}, <b>never more</b>.`,
    cEstJuste: (juste: number, total: number) => `And it's right! The correct answer adds <span class="v">+${juste}</span>. That makes ${total}.`,
  },
  confiance: {
    titre: "Your confidence level",
    regle: `<b>Right: your confidence <span class="v">adds</span> points.<br>Wrong: it <span class="r">takes</span> some away.</b><span>And the higher it was, the more the mistake costs.</span>`,
    siJuste: "If it's right",
    siFaux: "If it's wrong",
    coeur: (siJuste: number, siFaux: number) =>
      `The heart of the game: your <b>confidence</b>. On the left if your answer is right (${siJuste}), on the right if it's wrong (${siFaux}).`,
    moyen: (emoji: string, label: string) => `${emoji} <b>${label}</b>: confidence changes nothing.`,
    croisJuste: (emoji: string, label: string, gain: number) => `${emoji} <b>${label}</b>: if it's right, it <span class="v">adds ${gain}</span>.`,
    croisFaux: (perte: number) => `…but if it's wrong, it <span class="r">takes away ${perte}</span>.`,
    yeuxJuste: (emoji: string, label: string, gain: string) => `${emoji} <b>${label}</b>: right, <span class="v">${gain}</span>…`,
    yeuxFaux: (perte: string) => `…wrong, <span class="r">${perte}</span>! The whole base goes.`,
    retiens: `Remember: <b>right, your confidence adds; wrong, it takes away</b>. And the higher it was, <b>the more the mistake costs</b>.`,
    aToi: (emoji: string) => `<b>Your turn!</b> Pick a level and I'll show you. Try ${emoji}: it's the opposite.`,
    niveau: (emoji: string, label: string, siJuste: number, classeFaux: "r" | "v", siFaux: number) =>
      `${emoji} ${label}: <span class="v">${siJuste}</span> if it's right, <span class="${classeFaux}">${siFaux}</span> if it's wrong.`,
  },
  yeuxFermes: {
    enonce: "How many hearts does an octopus have?",
    choix: ["1", "2", "3", "8"],
    lea: "Léa",
    morale: (emojiMoyen: string, labelMoyen: string, gardes: number, emojiYeux: string) =>
      `<b>The game rewards judging your confidence well.</b><span>Wrong at ${emojiMoyen} ${labelMoyen}: you keep <span class="v">${gardes}</span>. Wrong with your eyes closed ${emojiYeux}: <span class="r">you lose everything</span>.</span>`,
    reponse: `Léa and I both answer "1". An octopus, one heart… right?`,
    puceBase: (base: number) => `${base} base`,
    etiquette: (nom: string, emoji: string, label: string) => `${nom} · ${emoji} ${label}`,
    leaPasSure: (emojiMoyen: string, labelMoyen: string, emojiYeux: string, labelYeux: string) =>
      `Léa isn't sure: <b>${emojiMoyen} ${labelMoyen}</b>. Me? <b>${emojiYeux} ${labelYeux}</b>. Easy!`,
    troisCoeurs: (base: number) => `Three hearts! Same mistake as Léa. Léa keeps <b>${base}</b>, I get <span class="r">zero</span>.`,
    voulu: (emoji: string) => `That's on purpose: being wrong with your eyes closed costs you. <b>Save ${emoji} for when you really know.</b>`,
  },
  resume: {
    base: (base: number) => `<b>Answering = ${base} points</b>, right or wrong. It's your capital: your confidence makes it grow or melt, never below zero.`,
    juste: (juste: number) => `<b>Got it right?</b> <span class="v">+${juste}</span> more.`,
    confiance: `<b>Your confidence</b> adds points when you're right… and takes some away when you're wrong.`,
    haute: `<b>High confidence and right:</b> you win more. <b>High confidence and wrong:</b> <span class="r">you lose big</span>.`,
    allie: (emoji: string, gain: string, perte: string) =>
      `<div class="tt-allie-titre"><b>Your confidence is crucial.</b></div>
       <div class="tt-bien"><span class="tt-icone" aria-hidden="true">🤝</span><strong>Your best ally</strong><span>judged well: ${emoji} and right, <span class="v">${gain}</span></span></div>
       <div class="tt-mal"><span class="tt-icone" aria-hidden="true">😈</span><strong>Your worst enemy</strong><span>judged badly: ${emoji} and wrong, <span class="r">${perte}</span></span></div>`,
    enResume: (base: number, juste: number) => `In short: <b>answering gives you ${base} points</b>, and a right answer <span class="v">${juste} more</span>.`,
    puis: `Then <b>your confidence</b>: right, it <span class="v">adds</span>; wrong, it <span class="r">takes away</span>.`,
    plusHaute: `The higher it is, the more it counts: <b>a lot won</b>, or <span class="r">a lot lost</span>.`,
    alliee: `Your confidence can be <span class="v">your best ally</span>… or <span class="r">your worst enemy</span>.`,
    essentiel: `That's the essentials: time to play! There are still <b>bonuses</b> (streaks, speed, time): that's next, if you like.`,
  },
  choisir: {
    legende: `<span><i class="tt-j-base"></i>the base</span><span><i class="tt-j-juste"></i>the right answer</span><span><i class="tt-j-mise"></i>what confidence adds</span><span><i class="tt-cout"></i>what it costs</span>`,
    curseur: (pourcent: number) => `You're <b class="tt-pv">${pourcent}%</b> sure`,
    pourcent: (n: number) => `${n}%`,
    cinqNiveaux: "The five confidence levels side by side: on the left if it's right, on the right if it's wrong.",
    ecart: (n: number) => `gap ${n}`,
    descend: (perte: string) => `It drops <b>much faster than it climbs</b>: +1 per step when it's right, down to <span class="r">${perte}</span> when it's wrong.`,
    quelNiveau: `So which level to pick? <b>It depends on how sure you are.</b> The number at the bottom: what it pays on average.`,
    bonNiveau: (pourcent: number, emoji: string, label: string, moyenne: string) =>
      `At ${pourcent}%, the right level: <b>${emoji} ${label}</b>. About ${moyenne} points.`,
    aToi: (emojiBas: string, emojiHaut: string) =>
      `<b>Your turn:</b> tell me how sure you are. I'll show you the level that pays the most. Under one chance in two: ${emojiBas}. Above three in four: ${emojiHaut}.`,
  },
  series: {
    carte: (n: number) => `Q${n}`,
    intro: "Chain right answers: <b>a streak pays from the second one on</b>. Watch!",
    flamme: (bonus: number) => (bonus ? `🔥 +${bonus}` : "🔥 ×1"),
    une: "One: nothing yet.",
    deux: (bonus: number) => `Two in a row: <span class="v">+${bonus}</span>!`,
    trois: (bonus: number) => `Three: +${bonus}. Getting hot!`,
    plafond: (max: number) => `Cap: +${max}`,
    plafondAtteint: (max: number) => `+${max}, and <b>that's where it stops</b>: it's the cap.`,
    toujours: (max: number) => `Still +${max}. A long streak doesn't decide the game on its own.`,
    rate: `Missed! A mistake, or silence, and <span class="r">the streak goes back to zero</span>.`,
  },
  rapide: {
    lea: "Léa",
    ines: "Inès",
    tom: "Tom",
    intro: "Everyone answers at the same time. What counts: <b>the moment you lock in your confidence</b>, not your first click.",
    jeCours: "I'm running with the others. Ready?",
    dernier: "Last… Then the right answer drops:",
    juste: "✓ right",
    faux: "✗ wrong",
    leaFaux: "Léa locked in first… but it's wrong. Nothing.",
    plusVive: (bonus: number) => `⚡ fastest · +${bonus}`,
    bravo: (bonus: number) => `<b>Among the right answers, the fastest wins +${bonus}</b>. Well done, Inès!`,
    regle: `You need <b>at least two right answers</b>, and only one fastest. In a perfect tie, nobody gets it.`,
  },
  temps: {
    enonce: "How many legs does a spider have?",
    choix: ["6", "8", "10", "12"],
    tonScore: "Your score",
    chrono: "The clock is ticking. It runs <b>until you give your confidence</b>.",
    ecoule: "Time's up!",
    pasEncore: `I picked "8", but haven't given my confidence yet! The question stays open… and <span class="r">time bites into my score</span>.`,
    retard: (s: number) => `+${s} s late`,
    morsure: (tic: number) => `Every ${tic} seconds, a bite…`,
    plusFort: "…harder and harder!",
    donnee: "Confidence given ✓",
    ouf: (secondes: number, points: number) => `Phew, I give my confidence: it stops. ${secondes} s late cost me <span class="r">${points} points</span>.`,
    pasDeReponse: "… you don't answer.",
    silence: "No answer",
    zero: `And if you don't answer at all? <span class="r">0 points</span>, not even the base…`,
    jusqua: (points: number) => `…and time bites down to <b>${points} points</b>. Never below zero, but still: <b>a wrong answer beats staying silent</b>.`,
  },
  addition: {
    mesPoints: "My points",
    regles: (base: number, juste: number, perte: string, gain: string, serieMax: number, vite: number): [string, string][] =>
      [
        ["Answering", `+${base}, right or wrong`],
        ["Being right", `+${juste}`],
        ["Your confidence", `from ${perte} to ${gain}: being wrong with your eyes closed costs a lot`],
        ["The streak", `+1 from the 2nd, up to +${serieMax}`],
        ["The fastest", `+${vite}, among the right answers`],
        ["The time", `after the clock, it bites into your score`],
      ],
    termes: {
      base: "the base",
      juste: "right",
      serie: "🔥 3rd in a row",
      vite: "⚡ the fastest",
      points: "points",
    },
    tout: (emoji: string) => `Let's put it all together! My question: right, with ${emoji} confidence, third in a row, and the fastest.`,
    total: (total: number) => `<b>${total} points</b> on a single question! On the big screen, every question replays its tally.`,
    maxi: (maxi: number, emoji: string) => `The most a question can pay: <b>${maxi}</b>. The least: <span class="r">0</span>, with ${emoji} on a wrong answer.`,
  },
};
