import type { Skill } from "@/data/skills";

type Props = { skill: Skill; index: number; id?: string };

/**
 * Contenu d'une page de compétence (textes et dessin), partagé par la montagne (Depths)
 * et l'aperçu du back-office. À placer dans un `@container` : les tailles en cqw suivent
 * la largeur de l'écran sur le site, celle de l'écran simulé dans l'aperçu.
 *
 * Le dessin est un masque rempli avec la couleur du texte : il devient transparent avec
 * lui quand la page est redessinée en WebGL (pageTextures.ts), et reste visible sinon.
 */
export function SkillText({ skill, index, id }: Props) {
  const drawing = `/skills/${skill.drawing}.webp`;
  return (
    <div className="flex flex-col-reverse justify-between gap-8 px-[8cqw] @xl:flex-row @xl:items-center @xl:gap-[3cqw]">
      <div className="min-w-0">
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
      </div>
      <div
        aria-hidden="true"
        data-skill-drawing={drawing}
        className="aspect-square w-[56cqw] shrink-0 bg-current mask-contain mask-center mask-no-repeat @xl:w-[34cqw]"
        style={{ maskImage: `url(${drawing})` }}
      />
    </div>
  );
}
