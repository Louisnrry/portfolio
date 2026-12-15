import type { Skill } from "@/data/skills";

type Props = { skill: Skill; index: number; id?: string };

/**
 * Textes d'une page de compétence, partagés par la montagne (Depths) et l'aperçu du
 * back-office. Tailles en cqw : sans conteneur, c'est la largeur de l'écran ; dans
 * l'aperçu, celle de l'écran simulé.
 */
export function SkillText({ skill, index, id }: Props) {
  return (
    <>
      <p aria-hidden="true" className="font-sf text-sm font-bold tracking-[0.2em]">
        {String(index + 1).padStart(2, "0")}
      </p>
      <h3
        id={id}
        className="mt-4 font-sf text-[clamp(2.75rem,8cqw,7.5rem)] leading-[0.85] font-extrabold tracking-[-0.06em]"
      >
        {skill.title}
      </h3>
      <p className="mt-8 max-w-[42ch] text-[clamp(1rem,1.5cqw,1.375rem)] leading-[1.5]">
        {skill.body}
      </p>
    </>
  );
}
