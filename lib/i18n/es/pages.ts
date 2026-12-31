/** La branche « pages » du dictionnaire espagnol — voir lib/i18n/es.ts. */
import type { Traduction } from "../types";

export const pages: NonNullable<Traduction["pages"]> = {
  aPropos: {
    titre: "Acerca de",
    accroche: "Imani Quiz es un proyecto de código abierto, hecho para divertirse y para aprender.",
    raisons: {
      amuser: {
        titre: "Para divertirse",
        texte:
          "Un quiz donde apuestas tu propia confianza: saber está bien; saber lo que sabes es todo el juego. De dos, de ocho o de cincuenta.",
      },
      apprendre: {
        titre: "Para aprender",
        texte:
          "Cada pantalla es una excusa para aprender algo: el tiempo real, la animación, la accesibilidad, las pruebas. Y cada pregunta, una excusa para retener.",
      },
      ouvert: {
        titre: "Código abierto",
        texte: "El código está abierto: puedes leerlo, inspirarte, reutilizarlo o proponer una idea. El juego es gratis y lo seguirá siendo.",
      },
      tous: {
        titre: "Para todo el mundo",
        texte:
          "El juego no presupone nada de quien juega: ni su género ni su nombre. Basta un apodo, las figuras no tienen género, y una pregunta que hiere se reporta como un error.",
      },
    },
    soutien: {
      titre: "Apoyar el proyecto",
      avecLien: "Si te gusta el juego y quieres animarnos a seguir, es por aquí.",
      sansLien: "Pronto habrá una página de apoyo. Mientras tanto, el mejor apoyo es jugar y contarnos lo que falla.",
      bouton: "Apoyar en Ko-fi",
      bientot: "Ko-fi · muy pronto",
    },
    version: (v: string) => `Versión ${v}`,
    ceQuiAChange: "Lo que ha cambiado",
    lireLeCode: "Ver el código en GitHub",
  },
  accessibilite: {
    titre: "Accesibilidad",
    accroche: "Lo que hace el juego para que pueda jugar el mayor número de personas, y dónde ajustarlo.",
    sections: {
      lire: {
        titre: "Leer",
        points: [
          "El texto crece hasta el 200 %, en seis pasos, sin tocar el zoom del navegador.",
          "Dos fuentes pensadas para la baja visión: Atkinson Hyperlegible y Luciole.",
          "Fondos claros y oscuros, y un veredicto que nunca se da solo con color.",
        ],
      },
      rythme: {
        titre: "Jugar a tu ritmo",
        points: [
          "En el Entrenamiento, el tiempo de respuesta se ajusta: 15, 30 o 60 segundos, o sin límite.",
          "El enunciado se escribe a la velocidad que elijas, o aparece de golpe.",
          "La pausa detiene el crono del Entrenamiento. En grupo, la mesa elige su tiempo, de 10 a 30 segundos.",
        ],
      },
      mouvement: {
        titre: "Menos movimiento",
        points: [
          "Las animaciones se reducen en el juego, y siguen solas el ajuste del sistema.",
          "Los efectos luminosos se han revisado para que nunca parpadeen en ráfaga.",
        ],
      },
      commandes: {
        titre: "Los controles",
        points: [
          "Ratón, teclado, pantalla táctil o mando de juego, e incluso varios a la vez.",
          "Todo el juego se maneja con el teclado; los atajos están en Opciones.",
        ],
      },
      ecoute: {
        titre: "Al oído",
        points: [
          "Las preguntas, el tiempo restante y el veredicto se anuncian al lector de pantalla.",
          "La música y los efectos se ajustan, o se silencian, por separado.",
        ],
      },
      tous: {
        titre: "Para todo el mundo",
        points: [
          "El juego solo pide un apodo, y nombra a las personas en vez de atribuirles un pronombre.",
          "Una pregunta que hiere, o que se equivoca, se reporta desde la partida.",
        ],
      },
    },
    options: "Ajustar todo esto en Opciones",
    luciole: {
      intro: "Fuente Luciole © Laurent Bourcellier & Jonathan Perez,",
      licence: "CC BY 4.0",
      lienDeLicence: "https://creativecommons.org/licenses/by/4.0/deed.es",
    },
  },
  nouveautes: {
    titre: "Novedades",
    version: (v: string) => `Versión ${v}`,
    parNature: "Ordenar por tipo",
    toutAfficher: "Mostrar todo",
    rienNeCorrespond: "Nada coincide con este filtro.",
    natures: { ajout: "Nuevo", correctif: "Corregido", changement: "Cambiado" },
    sortes: { nouveau: "Nuevo", ameliore: "Mejorado", corrige: "Corregido" },
  },
};
