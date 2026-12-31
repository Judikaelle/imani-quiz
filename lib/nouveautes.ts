/**
 * Les Nouveautés que lisent les joueurs : ce qui a changé, jour par jour, en
 * une phrase et dans leurs mots — ni version, ni chantier. `**…**` met en
 * gras ce qu'on doit voir en parcourant (lib/changelog-texte.tsx).
 *
 * Écrites à part du journal (lib/changelog.ts), qui reste le nôtre : détaillé,
 * versionné, coulisses comprises, lu dans l'onglet Journal du mode debug. Le
 * journal disait tout ; un joueur n'y cherche que ce qui change sous ses
 * doigts (décision de Pierre, 14 décembre 2026). La liste part de l'ouverture
 * au public, le 11 décembre 2026 : avant, il n'y avait pas de joueurs.
 *
 * Une livraison qui a des entrées visibles a son jour ici —
 * lib/nouveautes.test.ts le vérifie, faute de quoi on l'oublierait.
 */

export type SorteDeNouveaute = "nouveau" | "ameliore" | "corrige";

export interface Nouveaute {
  sorte: SorteDeNouveaute;
  fr: string;
  en: string;
  es: string;
}

export interface JourDeNouveautes {
  /** AAAA-MM-JJ, le plus récent en tête. */
  date: string;
  nouveautes: Nouveaute[];
}

export const ICONE_DE_SORTE: Record<SorteDeNouveaute, string> = { nouveau: "✨", ameliore: "🎨", corrige: "🔧" };

/** Avant, le journal ne parlait qu'à nous : il n'y avait pas de joueurs. */
export const OUVERTURE_AU_PUBLIC = "2026-12-11";

export const NOUVEAUTES: JourDeNouveautes[] = [
  {
    date: "2026-12-31",
    nouveautes: [
      {
        sorte: "nouveau",
        fr: "**Imani Quiz parle espagnol** : tout le jeu, et **toutes les questions**. Choisis ta langue avec le drapeau.",
        en: "**Imani Quiz speaks Spanish**: the whole game, and **every question**. Pick your language with the flag.",
        es: "**Imani Quiz habla español**: todo el juego y **todas las preguntas**. Elige tu idioma con la bandera.",
      },
      {
        sorte: "nouveau",
        fr: "Au reveal, **chaque réponse s'explique**, avec **une astuce pour t'en souvenir**.",
        en: "In the reveal, **every answer is explained**, with **a hint to help you remember it**.",
        es: "En la revelación, **cada respuesta se explica**, con **un truco para recordarla**.",
      },
      {
        sorte: "nouveau",
        fr: "À la même table, **chaque personne lit les questions dans sa langue**.",
        en: "At the same table, **everyone reads the questions in their own language**.",
        es: "En la misma mesa, **cada persona lee las preguntas en su idioma**.",
      },
      {
        sorte: "corrige",
        fr: "Plusieurs matières choisies ? **Chacune sort autant que les autres**.",
        en: "Picked several subjects? **Each one comes up as often as the others**.",
        es: "¿Varias materias elegidas? **Cada una sale tanto como las demás**.",
      },
      {
        sorte: "ameliore",
        fr: "Fin de partie plus simple : **l'album d'autocollants s'en va**.",
        en: "A simpler end of game: **the sticker album is gone**.",
        es: "Un final de partida más sencillo: **el álbum de pegatinas se va**.",
      },
      {
        sorte: "corrige",
        fr: "Sur téléphone, le titre de l'**Entraînement** **tient dans son cadre**.",
        en: "On phones, the **Practice** title **fits inside its frame**.",
        es: "En el teléfono, el título del **Entrenamiento** **cabe en su marco**.",
      },
      {
        sorte: "corrige",
        fr: "Les **sons** s'entendent **dès l'accueil**, avant même de choisir un pseudo.",
        en: "**Sounds** now play **right from the home page**, before you even pick a nickname.",
        es: "Los **sonidos** se oyen **desde la portada**, antes incluso de elegir un apodo.",
      },
    ],
  },
  {
    date: "2026-12-25",
    nouveautes: [
      {
        sorte: "corrige",
        fr: "En mode télé, **l'écran de la télé reste allumé** pendant toute la partie.",
        en: "In TV mode, **the TV screen stays on** for the whole game.",
        es: "En modo tele, **la pantalla de la tele sigue encendida** durante toda la partida.",
      },
      {
        sorte: "nouveau",
        fr: "Un téléphone n'a plus de batterie ? **Fais-le sortir de la table**, et la partie **continue sans attendre**.",
        en: "A phone ran out of battery? **Remove it from the table**, and the game **goes on without waiting**.",
        es: "¿Un teléfono sin batería? **Sácalo de la mesa** y la partida **sigue sin esperar**.",
      },
      {
        sorte: "corrige",
        fr: "Sur un téléphone sorti de la table, **un bouton te ramène** au salon ou à la partie suivante.",
        en: "On a phone removed from the table, **a button brings you back** to the lobby or the next game.",
        es: "En un teléfono que ha salido de la mesa, **un botón te devuelve** a la sala o a la partida siguiente.",
      },
      {
        sorte: "ameliore",
        fr: "Devant la télé, **ton téléphone garde le suspense** : le verdict tombe **d'abord sur la télé**.",
        en: "In front of the TV, **your phone keeps the suspense**: the verdict lands **on the TV first**.",
        es: "Frente a la tele, **tu teléfono guarda el suspense**: el veredicto cae **primero en la tele**.",
      },
      {
        sorte: "nouveau",
        fr: "À la fin, ton téléphone t'annonce **ta place, avec un mot pour la revanche**.",
        en: "At the end, your phone tells you **your place, with a word for the rematch**.",
        es: "Al final, tu teléfono te anuncia **tu puesto, con unas palabras para la revancha**.",
      },
      {
        sorte: "ameliore",
        fr: "Sur **téléphone**, la question, les réponses et la confiance **tiennent sur un seul écran**.",
        en: "On **phones**, the question, the answers and the confidence **fit on a single screen**.",
        es: "En el **teléfono**, la pregunta, las respuestas y la confianza **caben en una sola pantalla**.",
      },
      {
        sorte: "ameliore",
        fr: "Devant la télé, ton téléphone **fait de nouveau un son** quand tu réponds.",
        en: "In front of the TV, your phone **plays a sound again** when you answer.",
        es: "Frente a la tele, tu teléfono **vuelve a sonar** cuando respondes.",
      },
    ],
  },
  {
    date: "2026-12-22",
    nouveautes: [
      {
        sorte: "nouveau",
        fr: "**Jouez à plusieurs sur une seule télé** : au salon, « Jouer sur la télé », puis **scannez le QR code** ; chaque téléphone sert de manette.",
        en: "**Play together on a single TV**: in the lobby, pick “Play on the TV”, then **scan the QR code**; each phone becomes a controller.",
        es: "**Juega en grupo con una sola tele**: en la sala, «Jugar en la tele», y **escanea el código QR**; cada teléfono sirve de mando.",
      },
      {
        sorte: "nouveau",
        fr: "Devant la télé, **le premier téléphone tient la télécommande**, et **« Rejouer » garde toute la table assise**.",
        en: "In front of the TV, **the first phone holds the remote**, and **\"Play again\" keeps the whole table seated**.",
        es: "Frente a la tele, **el primer teléfono lleva el mando**, y **«Volver a jugar» mantiene toda la mesa**.",
      },
      {
        sorte: "nouveau",
        fr: "**Le QR code s'affiche en grand** d'un clic, pour scanner du fond de la pièce, et **« Copier le lien »** l'envoie dans un message.",
        en: "**The QR code fills the screen** in one click, to scan from the back of the room, and **“Copy the link”** lets you send it in a message.",
        es: "**El código QR se ve en grande** con un clic, para escanear desde lejos, y **«Copiar el enlace»** lo envía en un mensaje.",
      },
      {
        sorte: "ameliore",
        fr: "Au salon, **un même guide** propose de découvrir le jeu et te l'explique.",
        en: "In the lobby, **the same guide** offers to show you the game and explains it.",
        es: "En la sala, **una misma guía** propone descubrir el juego y te lo explica.",
      },
      {
        sorte: "corrige",
        fr: "Sur **téléphone**, la bulle qui propose de découvrir le jeu **se lit enfin** normalement.",
        en: "On **phones**, the bubble offering to show you the game is **finally readable**.",
        es: "En el **teléfono**, el globo que propone descubrir el juego **por fin se lee** bien.",
      },
      {
        sorte: "ameliore",
        fr: "Au salon, **masquer le code** ne laisse **plus de phrase en trop** dessous.",
        en: "In the lobby, **hiding the code** leaves **no extra caption** below it.",
        es: "En la sala, **ocultar el código** ya **no deja ninguna frase de más** debajo.",
      },
    ],
  },
  {
    date: "2026-12-20",
    nouveautes: [
      {
        sorte: "corrige",
        fr: "Le **Battle Royale** s'ouvre **sans figer l'écran**, surtout sur téléphone.",
        en: "**Battle Royale** opens **without freezing the screen**, especially on phones.",
        es: "El **Battle Royale** se abre **sin congelar la pantalla**, sobre todo en el teléfono.",
      },
    ],
  },
  {
    date: "2026-12-18",
    nouveautes: [
      {
        sorte: "ameliore",
        fr: "Les **sons courts** sont **accordés à la musique**, qui **baisse** le temps d'un verdict ou d'une victoire.",
        en: "The **short sounds** are **in tune with the music**, which **dips** for a verdict or a win.",
        es: "Los **sonidos cortos** están **afinados con la música**, que **baja** durante un veredicto o una victoria.",
      },
    ],
  },
  {
    date: "2026-12-17",
    nouveautes: [
      {
        sorte: "ameliore",
        fr: "Les **Mentions légales** disent ce que le jeu mesure, de façon **anonyme**, et comment le refuser.",
        en: "The **Legal notice** says what the game measures, **anonymously**, and how to opt out.",
        es: "El **Aviso legal** dice lo que mide el juego, de forma **anónima**, y cómo rechazarlo.",
      },
    ],
  },
  {
    date: "2026-12-16",
    nouveautes: [
      {
        sorte: "corrige",
        fr: "Le **drapeau** en bas à gauche change bien la langue de l'accueil.",
        en: "The **flag** at the bottom left now changes the home page language.",
        es: "La **bandera** de abajo a la izquierda ya cambia el idioma de la portada.",
      },
      {
        sorte: "ameliore",
        fr: "Un navigateur en anglais arrive **directement en anglais**.",
        en: "An English-language browser now lands **straight in English**.",
        es: "Un navegador en inglés llega **directamente en inglés**.",
      },
    ],
  },
  {
    date: "2026-12-14",
    nouveautes: [
      {
        sorte: "nouveau",
        fr: "Dans l'Arène, la **confiance** de chacun se dévoile **au moment où elle est drôle** : avant la question, juste avant le verdict, ou après.",
        en: "In the Arena, everyone's **confidence** is revealed **when it's funny**: before the question, just before the verdict, or after.",
        es: "En la Arena, la **confianza** de cada cual se revela **cuando tiene gracia**: antes de la pregunta, justo antes del veredicto o después.",
      },
      {
        sorte: "nouveau",
        fr: "**Trente-deux petites phrases** commentent ces moments, et changent d'une question à l'autre.",
        en: "**Thirty-two little lines** comment on those moments, and change from one question to the next.",
        es: "**Treinta y dos frasecitas** comentan esos momentos, y cambian de una pregunta a otra.",
      },
      {
        sorte: "corrige",
        fr: "Au **classement**, les points perdus suivent l'arrondi de la barre.",
        en: "In the **standings**, lost points now follow the rounded end of the bar.",
        es: "En la **clasificación**, los puntos perdidos siguen la curva de la barra.",
      },
      {
        sorte: "ameliore",
        fr: "Les **Nouveautés** se lisent **jour par jour**, en une phrase par changement.",
        en: "**What's new** now reads **day by day**, one sentence per change.",
        es: "Las **Novedades** se leen **día a día**, con una frase por cambio.",
      },
      {
        sorte: "nouveau",
        fr: "Dans le Récap de fin de partie, les **emotes font du bruit**, comme au Battle Royale.",
        en: "In the end-of-game Recap, **emotes now make a sound**, just like in Battle Royale.",
        es: "En el resumen del final de partida, los **emotes hacen ruido**, como en el Battle Royale.",
      },
    ],
  },
  {
    date: "2026-12-13",
    nouveautes: [
      {
        sorte: "corrige",
        fr: "La fenêtre des **Options** garde sa taille quand on passe d'un onglet à l'autre.",
        en: "The **Options** window keeps its size when you switch tabs.",
        es: "La ventana de **Opciones** mantiene su tamaño al pasar de una pestaña a otra.",
      },
      {
        sorte: "ameliore",
        fr: "Un retour demande **au moins une phrase** : le formulaire dit combien de caractères il manque.",
        en: "Feedback needs **at least one sentence**: the form tells you how many characters are missing.",
        es: "Un comentario pide **al menos una frase**: el formulario dice cuántos caracteres faltan.",
      },
      {
        sorte: "ameliore",
        fr: "Sans compte, l'**Historique** est caché pour l'instant : il reviendra avec les comptes.",
        en: "Without an account, **History** is hidden for now: it will come back with accounts.",
        es: "Sin cuenta, el **Historial** está oculto por ahora: volverá con las cuentas.",
      },
    ],
  },
  {
    date: "2026-12-11",
    nouveautes: [
      {
        sorte: "nouveau",
        fr: "**Imani Quiz s'ouvre à tout le monde !** Un **pseudo** suffit pour jouer, seul ou à plusieurs, en français ou en anglais.",
        en: "**Imani Quiz opens to everyone!** A **nickname** is all you need to play, solo or with friends, in French or English.",
        es: "**¡Imani Quiz se abre a todo el mundo!** Basta un **apodo** para jugar, a solas o en grupo, en francés o en inglés.",
      },
      {
        sorte: "nouveau",
        fr: "**Essaie une question** directement sur l'accueil, avant même de choisir un pseudo.",
        en: "**Try a question** right on the home page, before you even pick a nickname.",
        es: "**Prueba una pregunta** en la misma portada, antes incluso de elegir un apodo.",
      },
      {
        sorte: "nouveau",
        fr: "Un bouton **« Un retour ? »** en bas à gauche : un bug, une idée, on lit tout.",
        en: "A **“Feedback?”** button at the bottom left: a bug, an idea, we read everything.",
        es: "Un botón **«¿Algo que decir?»** abajo a la izquierda: un fallo, una idea, lo leemos todo.",
      },
      {
        sorte: "nouveau",
        fr: "Une page **Mentions légales** dit ce que le jeu garde de toi, et comment le faire effacer.",
        en: "A **Legal notice** page says what the game keeps about you, and how to have it erased.",
        es: "Una página de **Aviso legal** dice lo que el juego guarda de ti y cómo borrarlo.",
      },
      {
        sorte: "nouveau",
        fr: "Tu peux soutenir le jeu sur **Ko-fi**, depuis « À propos ».",
        en: "You can support the game on **Ko-fi**, from “About”.",
        es: "Puedes apoyar el juego en **Ko-fi**, desde «Acerca de».",
      },
      {
        sorte: "ameliore",
        fr: "Les **flèches du clavier** marchent **dans tout le jeu**, comme la manette.",
        en: "**Arrow keys** work **everywhere in the game**, just like a controller.",
        es: "Las **flechas del teclado** funcionan **en todo el juego**, como el mando.",
      },
      {
        sorte: "ameliore",
        fr: "En Multijoueur, la question se joue **au milieu de l'écran**.",
        en: "In Multiplayer, the question now sits **in the middle of the screen**.",
        es: "En Multijugador, la pregunta se juega **en el centro de la pantalla**.",
      },
      {
        sorte: "ameliore",
        fr: "Sans compte, ta progression tient **un mois** après ta dernière visite.",
        en: "Without an account, your progress lasts **a month** after your last visit.",
        es: "Sin cuenta, tu progreso se conserva **un mes** después de tu última visita.",
      },
      {
        sorte: "corrige",
        fr: "Les **emojis** s'affichent bien sur les pages publiques.",
        en: "**Emojis** now show up properly on public pages.",
        es: "Los **emojis** se ven bien en las páginas públicas.",
      },
    ],
  },
];

/** Ce que la pastille du menu compare à ce qu'on a déjà lu. */
export const DERNIERES_NOUVEAUTES = NOUVEAUTES[0].date;
