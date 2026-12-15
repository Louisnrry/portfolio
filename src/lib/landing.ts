/**
 * Adresses qui ouvrent l'accueil directement à une étape du parcours : l'accueil saute
 * alors l'arrivée (Hero) et Depths s'y place. C'est le retour depuis la page d'un projet
 * (« Projets ») ou depuis la page de contact (dernière phrase d'« À propos »).
 */
export const PROJECTS_HASH = "#projets";
export const CONTACT_HASH = "#contact";

export const landingHash = () => {
  const { hash } = window.location;
  return hash === PROJECTS_HASH || hash === CONTACT_HASH ? hash : null;
};
