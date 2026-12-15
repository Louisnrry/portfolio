import data from "./skills.json";

/**
 * Compétences présentées sur les patchs de neige de la montagne (section Depths),
 * dans l'ordre du parcours. Une entrée = une page blanche, une par patch (skillsTour.ts).
 * Les textes sont dans skills.json, modifiable depuis le back-office (/admin, en dev).
 *
 * TODO(contenu) : titres et textes à fournir par Louis (lorem ipsum provisoire).
 */
export type Skill = {
  title: string;
  body: string;
  /** Dessin à l'encre : public/skills/<drawing>.webp. Il suit la compétence si on la déplace. */
  drawing: string;
};

export const skills: Skill[] = data;
