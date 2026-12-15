import { about } from "@/data/about";

/** Phrases de la page « À propos », dans l'ordre ; la formation s'ajoute après la première. */
export const ABOUT_PHRASES: readonly string[] = about.education
  ? [about.phrases[0], `Formation : ${about.education}`, ...about.phrases.slice(1)]
  : about.phrases;

/** Longueur de scroll pour passer d'une phrase à la suivante, en % de hauteur d'écran. */
const SCROLL_PER_PHRASE = 80;
/** Longueur de scroll du défilement latéral, même unité. */
export const ABOUT_SCROLL = (ABOUT_PHRASES.length - 1) * SCROLL_PER_PHRASE;

/** Ralentissement sur chaque phrase : 0 = vitesse constante, 1 = arrêt complet. */
const DWELL = 0.85;
/** Une phrase s'écrit quand il lui reste cette part d'écran à parcourir. */
const WRITE_FROM = 0.5;

/**
 * Position du défilement (0 = première phrase, 1 = deuxième…) pour une progression q
 * (0 → 1) : le mouvement ralentit sur chaque phrase, le temps de la lire, sans s'arrêter.
 */
export function phrasePosition(q: number) {
  const linear = Math.min(1, Math.max(0, q)) * (ABOUT_PHRASES.length - 1);
  return linear - (DWELL * Math.sin(2 * Math.PI * linear)) / (2 * Math.PI);
}

/** La phrase i est-elle assez entrée à l'écran pour s'écrire ? */
export const isPhraseReached = (i: number, position: number) => position >= i - WRITE_FROM;
