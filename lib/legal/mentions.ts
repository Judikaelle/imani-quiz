import type { Langue } from "@/lib/i18n/langues";

/**
 * Les mentions légales et la confidentialité, sur une page
 * (/mentions-legales) — rédigées le 11 décembre 2026 avec Pierre.
 *
 * L'éditeur est un particulier : la loi (LCEN, art. 6, III, 2) le dispense de
 * publier son nom, à condition que l'hébergeur le connaisse. Les durées sont
 * celles que tient chaque nuit lib/db/conservation.ts.
 *
 * N'Y ÉCRIRE QUE CE QUI EST VRAI. Un outil de mesure d'audience, une
 * publicité, un cookie tiers ou une nouvelle donnée gardée demandent de
 * réécrire cette page avant d'être livrés.
 */
export const CONTACT = "imaniquiz@protonmail.com";

export interface Section {
  titre: string;
  paragraphes: string[];
}

export const MENTIONS: Record<Langue, { titre: string; accroche: string; misAJour: string; sections: Section[] }> = {
  fr: {
    titre: "Mentions légales",
    accroche: "Qui édite Imani Quiz, qui l'héberge, et ce que le jeu garde de toi.",
    misAJour: "Mis à jour le 17 décembre 2026.",
    sections: [
      {
        titre: "Édition",
        paragraphes: [
          "Imani Quiz est édité à titre non professionnel par un particulier, qui a choisi, comme la loi le permet (article 6, III, 2 de la loi n° 2004-575 du 21 juin 2004), de ne pas publier son identité : l'hébergeur la connaît.",
          `Contact : ${CONTACT}.`,
        ],
      },
      {
        titre: "Hébergement",
        paragraphes: [
          "Le site est hébergé par Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis — vercel.com. Il est servi depuis Dublin (Irlande).",
          "Les données du jeu sont stockées par Turso (ChiselStrike, Inc.), États-Unis — turso.tech.",
        ],
      },
      {
        titre: "Ce que le jeu garde",
        paragraphes: [
          "Le pseudo que tu choisis, et ce que tu fais en jouant : tes réponses, tes scores, ta figure, tes statistiques.",
          "Les retours que tu envoies avec « Un retour ? » et les questions que tu signales, avec leur raison.",
          "Ton adresse IP, seulement pour limiter les envois répétés (retours, signalements, connexions).",
          "Les erreurs du serveur, avec la page touchée et le pseudo de qui jouait, pour réparer.",
          "Une mesure d'audience anonyme, pour savoir jusqu'où va qui découvre le jeu : les étapes passées (accueil vu, question d'essai jouée, pseudo choisi, première partie, partie finie), le genre d'appareil (mobile, tablette ou ordinateur), le nom du site d'où tu arrives — pas l'adresse de la page — et la langue. Ni ton pseudo, ni ton adresse IP, ni le détail de ton navigateur n'y sont liés.",
          "Rien d'autre : pas de nom, pas de courriel, pas de genre, pas de date de naissance.",
        ],
      },
      {
        titre: "Pourquoi",
        paragraphes: [
          "Pour faire marcher le jeu, te rendre ta progression, corriger les questions, voir où l'on décroche en le découvrant, et le protéger des abus. C'est l'intérêt légitime de l'éditeur (article 6.1.f du RGPD). Rien n'est vendu, rien ne sert à la publicité, rien n'est partagé.",
        ],
      },
      {
        titre: "Combien de temps",
        paragraphes: [
          "Ta session : un mois après ta dernière visite.",
          "Tes parties : anonymisées un an après ta dernière activité. Ton pseudo devient « Anonyme » partout ; les scores restent, pour ne pas fausser les parties des autres.",
          "Les retours et les signalements : effacés un an après avoir été traités.",
          "Les adresses IP : effacées au bout de 24 heures.",
          "La mesure d'audience : effacée au bout de 13 mois.",
        ],
      },
      {
        titre: "Cookies",
        paragraphes: [
          "Trois cookies, tous de ce site : celui de ta session, pour jouer ; celui de la langue que tu as choisie (un an) ; et « tq-visite » (13 mois, jamais prolongé), un numéro tiré au hasard qui sert seulement à la mesure d'audience ci-dessus. Il ne suit rien hors d'Imani Quiz et ne sert à rien d'autre : la CNIL dispense ce genre de mesure de consentement, donc pas de bandeau. Tes autres réglages (son, affichage) restent dans ton navigateur. Pas de publicité, pas de cookie tiers.",
          "Pour que rien ne soit mesuré, active « Do Not Track » ou « Global Privacy Control » dans ton navigateur : le jeu les respecte.",
        ],
      },
      {
        titre: "Tes droits",
        paragraphes: [
          `Tu peux demander à voir, corriger ou effacer tes données, ou t'opposer à leur usage, en écrivant à ${CONTACT}. Comme le jeu ne connaît que ton pseudo, donne-le, avec à peu près quand tu as joué.`,
          "Si la réponse ne te convient pas, tu peux saisir la CNIL (cnil.fr).",
        ],
      },
      {
        titre: "Liens et emprunts",
        paragraphes: [
          "Les liens vers GitHub et Ko-fi mènent à des sites qui ont leurs propres règles. Les emojis viennent de Firefox OS Emoji (© Mozilla, github.com/mozilla/fxemoji), la police Luciole de Laurent Bourcellier et Jonathan Perez : tous deux sous licence CC BY 4.0 (creativecommons.org/licenses/by/4.0).",
        ],
      },
    ],
  },
  en: {
    titre: "Legal notice",
    accroche: "Who publishes Imani Quiz, who hosts it, and what the game keeps about you.",
    misAJour: "Updated December 17, 2026.",
    sections: [
      {
        titre: "Publisher",
        paragraphes: [
          "Imani Quiz is published on a non-professional basis by a private individual who, as French law allows (article 6, III, 2 of law no. 2004-575 of June 21, 2004), chose not to publish their identity: the host knows it.",
          `Contact: ${CONTACT}.`,
        ],
      },
      {
        titre: "Hosting",
        paragraphes: [
          "The site is hosted by Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, USA — vercel.com. It is served from Dublin (Ireland).",
          "Game data is stored by Turso (ChiselStrike, Inc.), USA — turso.tech.",
        ],
      },
      {
        titre: "What the game keeps",
        paragraphes: [
          "The nickname you pick, and what you do while playing: your answers, scores, figure and stats.",
          "The feedback you send with “Feedback?” and the questions you report, with their reason.",
          "Your IP address, only to limit repeated sending (feedback, reports, logins).",
          "Server errors, with the page affected and the nickname of whoever was playing, so we can fix them.",
          "Anonymous audience measurement, to learn how far newcomers get: the steps reached (home page seen, sample question played, nickname picked, first game, game finished), the kind of device (phone, tablet or computer), the name of the site you came from — not the page address — and the language. It isn't linked to your nickname, your IP address or the details of your browser.",
          "Nothing else: no name, no email, no gender, no date of birth.",
        ],
      },
      {
        titre: "Why",
        paragraphes: [
          "To run the game, give you back your progress, fix questions, see where newcomers drop off, and protect the game from abuse. This is the publisher's legitimate interest (GDPR article 6.1.f). Nothing is sold, used for advertising, or shared.",
        ],
      },
      {
        titre: "How long",
        paragraphes: [
          "Your session: one month after your last visit.",
          "Your games: anonymized one year after your last activity. Your nickname becomes “Anonyme” everywhere; scores stay, so other players' games aren't distorted.",
          "Feedback and reports: deleted one year after being handled.",
          "IP addresses: deleted after 24 hours.",
          "Audience measurement: deleted after 13 months.",
        ],
      },
      {
        titre: "Cookies",
        paragraphes: [
          "Three cookies, all from this site: your session, to play; the language you picked (one year); and “tq-visite” (13 months, never extended), a random number used only for the audience measurement above. It tracks nothing outside Imani Quiz and serves no other purpose: the CNIL exempts this kind of measurement from consent, so no banner. Your other settings (sound, display) stay in your browser. No ads, no third-party cookies.",
          "To not be measured at all, turn on “Do Not Track” or “Global Privacy Control” in your browser: the game honors both.",
        ],
      },
      {
        titre: "Your rights",
        paragraphes: [
          `You can ask to see, correct or delete your data, or object to its use, by writing to ${CONTACT}. Since the game only knows your nickname, include it, with roughly when you played.`,
          "If you're not satisfied with the answer, you can contact the CNIL, the French data protection authority (cnil.fr).",
        ],
      },
      {
        titre: "Links and credits",
        paragraphes: [
          "The links to GitHub and Ko-fi lead to sites with their own rules. Emojis come from Firefox OS Emoji (© Mozilla, github.com/mozilla/fxemoji); the Luciole font is by Laurent Bourcellier and Jonathan Perez: both under the CC BY 4.0 licence (creativecommons.org/licenses/by/4.0).",
        ],
      },
    ],
  },
  es: {
    titre: "Aviso legal",
    accroche: "Quién publica Imani Quiz, quién lo aloja y qué guarda el juego sobre ti.",
    misAJour: "Actualizado el 17 de diciembre de 2026.",
    sections: [
      {
        titre: "Publicación",
        paragraphes: [
          "Imani Quiz lo publica, a título no profesional, una persona particular que, como permite la ley francesa (artículo 6, III, 2 de la ley n.º 2004-575 del 21 de junio de 2004), ha elegido no hacer pública su identidad: el proveedor de alojamiento la conoce.",
          `Contacto: ${CONTACT}.`,
        ],
      },
      {
        titre: "Alojamiento",
        paragraphes: [
          "El sitio está alojado por Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, Estados Unidos — vercel.com. Se sirve desde Dublín (Irlanda).",
          "Los datos del juego los almacena Turso (ChiselStrike, Inc.), Estados Unidos — turso.tech.",
        ],
      },
      {
        titre: "Lo que guarda el juego",
        paragraphes: [
          "El apodo que eliges y lo que haces al jugar: tus respuestas, tus puntuaciones, tu figura, tus estadísticas.",
          "Los comentarios que envías con «¿Algo que decir?» y las preguntas que señalas, con su motivo.",
          "Tu dirección IP, solo para limitar los envíos repetidos (comentarios, avisos, conexiones).",
          "Los errores del servidor, con la página afectada y el apodo de quien jugaba, para repararlos.",
          "Una medición de audiencia anónima, para saber hasta dónde llega quien descubre el juego: las etapas alcanzadas (portada vista, pregunta de prueba jugada, apodo elegido, primera partida, partida terminada), el tipo de dispositivo (teléfono, tableta u ordenador), el nombre del sitio desde el que llegas — no la dirección de la página — y el idioma. No se vincula a tu apodo, ni a tu dirección IP, ni a los detalles de tu navegador.",
          "Nada más: ni nombre, ni correo, ni género, ni fecha de nacimiento.",
        ],
      },
      {
        titre: "Para qué",
        paragraphes: [
          "Para que el juego funcione, devolverte tu progreso, corregir las preguntas, ver dónde se abandona al descubrirlo y protegerlo de los abusos. Es el interés legítimo de quien lo publica (artículo 6.1.f del RGPD). No se vende nada, nada sirve para publicidad, nada se comparte.",
        ],
      },
      {
        titre: "Durante cuánto tiempo",
        paragraphes: [
          "Tu sesión: un mes después de tu última visita.",
          "Tus partidas: anonimizadas un año después de tu última actividad. Tu apodo pasa a ser «Anonyme» en todas partes; las puntuaciones se quedan, para no falsear las partidas de las demás personas.",
          "Los comentarios y los avisos: borrados un año después de haberse tratado.",
          "Las direcciones IP: borradas al cabo de 24 horas.",
          "La medición de audiencia: borrada al cabo de 13 meses.",
        ],
      },
      {
        titre: "Cookies",
        paragraphes: [
          "Tres cookies, todas de este sitio: la de tu sesión, para jugar; la del idioma que has elegido (un año); y «tq-visite» (13 meses, nunca prolongada), un número sacado al azar que solo sirve para la medición de audiencia de arriba. No sigue nada fuera de Imani Quiz y no sirve para nada más: la CNIL exime este tipo de medición del consentimiento, así que no hay aviso de cookies. Tus demás ajustes (sonido, pantalla) se quedan en tu navegador. Sin publicidad, sin cookies de terceros.",
          "Para que no se mida nada, activa «Do Not Track» o «Global Privacy Control» en tu navegador: el juego los respeta.",
        ],
      },
      {
        titre: "Tus derechos",
        paragraphes: [
          `Puedes pedir ver, corregir o borrar tus datos, u oponerte a su uso, escribiendo a ${CONTACT}. Como el juego solo conoce tu apodo, indícalo, junto con cuándo jugaste, más o menos.`,
          "Si la respuesta no te convence, puedes acudir a la CNIL, la autoridad francesa de protección de datos (cnil.fr).",
        ],
      },
      {
        titre: "Enlaces y créditos",
        paragraphes: [
          "Los enlaces a GitHub y Ko-fi llevan a sitios que tienen sus propias reglas. Los emojis vienen de Firefox OS Emoji (© Mozilla, github.com/mozilla/fxemoji), y la tipografía Luciole es de Laurent Bourcellier y Jonathan Perez: ambos con licencia CC BY 4.0 (creativecommons.org/licenses/by/4.0).",
        ],
      },
    ],
  },
};
