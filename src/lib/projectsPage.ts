/**
 * Adresse de la page « Projets » dans le parcours de l'accueil. Avec elle, l'accueil saute
 * l'arrivée (Hero) et se place directement dans le nuage (Depths) : c'est le retour depuis
 * la page d'un projet.
 */
export const PROJECTS_HASH = "#projets";

export const opensOnProjects = () => window.location.hash === PROJECTS_HASH;
