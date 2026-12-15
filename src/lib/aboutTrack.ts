import { about } from "@/data/about";
import { contact } from "@/data/contact";

/**
 * Phrases de la page « À propos », dans l'ordre ; la formation s'ajoute après la première.
 * La dernière, avec son bouton, mène à la page de contact.
 */
export const ABOUT_PHRASES: readonly string[] = [
  about.phrases[0],
  ...(about.education ? [`Formation : ${about.education}`] : []),
  ...about.phrases.slice(1),
  contact.title,
];
export const LAST_PHRASE = ABOUT_PHRASES.length - 1;

/** Longueur de scroll pour passer d'une phrase à la suivante, en % de hauteur d'écran. */
const SCROLL_PER_PHRASE = 80;
/** Longueur de scroll du défilement latéral, même unité. */
export const ABOUT_SCROLL = LAST_PHRASE * SCROLL_PER_PHRASE;

/** Ralentissement sur chaque phrase : 0 = vitesse constante, 1 = arrêt complet. */
const DWELL = 0.85;
/** Une phrase s'écrit quand il lui reste cette part d'écran à parcourir. */
const WRITE_FROM = 0.5;

/**
 * Position du défilement (0 = première phrase, 1 = deuxième…) pour une progression q
 * (0 → 1) : le mouvement ralentit sur chaque phrase, le temps de la lire, sans s'arrêter.
 */
export function phrasePosition(q: number) {
  const linear = Math.min(1, Math.max(0, q)) * LAST_PHRASE;
  return linear - (DWELL * Math.sin(2 * Math.PI * linear)) / (2 * Math.PI);
}

/** La phrase i est-elle assez entrée à l'écran pour s'écrire ? */
export const isPhraseReached = (i: number, position: number) => position >= i - WRITE_FROM;
