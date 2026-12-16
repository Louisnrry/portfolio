/**
 * Adresses qui ouvrent l'accueil directement à une étape du parcours : l'accueil saute
 * alors l'arrivée (Hero) et Depths s'y place. C'est le retour depuis la page d'un projet
 * (« Projets ») ou depuis la page de contact (dernière phrase d'« À propos »), et la cible
 * des liens du menu d'arrivée (HeroNav).
 */
export const SKILLS_HASH = "#competences";
export const PROJECTS_HASH = "#projets";
export const CONTACT_HASH = "#contact";

const HASHES = [SKILLS_HASH, PROJECTS_HASH, CONTACT_HASH] as const;
export type LandingHash = (typeof HASHES)[number];

export const landingHash = (): LandingHash | null =>
  HASHES.find((hash) => hash === window.location.hash) ?? null;

const listeners = new Set<(step: LandingHash) => void>();

/** Écoute les demandes de saut vers une étape, depuis l'accueil déjà affiché. */
export function onStepRequest(listener: (step: LandingHash) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Demande à aller tout de suite à une étape. Renvoie false si personne n'écoute (niveau
 * Statique) : l'ancre du navigateur suffit alors.
 */
export function requestStep(step: LandingHash) {
  listeners.forEach((listener) => listener(step));
  return listeners.size > 0;
}
