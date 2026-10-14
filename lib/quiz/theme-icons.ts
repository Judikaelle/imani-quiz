// Purely decorative — helps a subject register at a glance in a 13-card grid
// rather than reading every label. Falls back to a generic page icon for any
// slug not listed here (new cg-* subjects, KB types not yet mapped).
export const THEME_ICONS: Record<string, string> = {
  // Culture générale
  "cg-chimie": "🔬",
  "cg-physique": "⚡",
  "cg-biologie": "🌱",
  "cg-mathematiques": "🔢",
  "cg-art": "🎨",
  "cg-histoire": "🏛️",
  "cg-geographie": "🌍",
  "cg-mythologie": "🏛️",
  "cg-litterature": "📚",
  "cg-sport": "🏅",
  "cg-cinema": "🎬",
  "cg-jeux-video": "🎮",
  "cg-psychologie": "💭",
  "cg-sociologie": "🏙️",
  "cg-anthropologie": "🗿",
  "cg-economie": "💰",
  "cg-philosophie": "📜",
  film: "🎬",
  serie: "📺",
  livre: "📖",
  "jeu-video": "🎮",
  // Base de connaissance
  concept: "💡",
  personne: "👤",
  "prise-de-position": "🗣️",
  ouvrage: "📖",
  debat: "💬",
  philosophie: "📜",
  sociologie: "🏙️",
  economie: "💰",
  politique: "🗳️",
  psychologie: "💭",
  actualite: "📰",
  cinema: "🎞️",
  numerique: "💻",
};

export function themeIcon(slug: string): string {
  return THEME_ICONS[slug] ?? "📄";
}
