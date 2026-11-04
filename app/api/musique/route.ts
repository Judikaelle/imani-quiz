import { readdir } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

const AUDIO_EXTENSIONS = new Set([".mp3", ".ogg", ".m4a", ".wav", ".webm"]);

/**
 * Deux listes de lecture, remplies par simple dépôt de fichiers :
 *
 *   public/audio/duel/       le fond des questions, en rotation
 *   public/audio/duel-menu/  les thèmes du menu, joués en entier l'un après l'autre
 *
 * Aucun manifeste à tenir à jour — ce qui est dans le dossier est joué.
 *
 * Servie sous /api/duel/tracks tant que le duel existait, et pour tous les
 * modes déjà : seule l'adresse a changé avec lui. Les dossiers gardent leur
 * nom, comme les réglages « duel-* » des joueurs.
 */
async function listIn(folder: string): Promise<string[]> {
  const dir = path.join(process.cwd(), "public", "audio", folder);
  try {
    const files = await readdir(dir);
    return files
      .filter((f) => AUDIO_EXTENSIONS.has(path.extname(f).toLowerCase()))
      .sort()
      .map((f) => `/audio/${folder}/${encodeURIComponent(f)}`);
  } catch {
    return [];
  }
}

export async function GET() {
  const [tracks, menu] = await Promise.all([listIn("duel"), listIn("duel-menu")]);
  // Les deux listes sont renvoyées entières : c'est le client qui tire, pour
  // que deux parties d'affilée n'ouvrent pas sur la même musique.
  return NextResponse.json({ tracks, menu });
}
