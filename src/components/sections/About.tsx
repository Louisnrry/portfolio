import { about } from "@/data/about";

/**
 * Contenu de la page « À propos », écrite sur la dernière page blanche, au sommet (Depths).
 * Même papier et même écriture à l'encre ([data-ink-write]) que la page « Projets ».
 * À placer dans un `@container` de la taille de l'écran.
 */
export function About() {
  const paragraphs = about.education
    ? [...about.paragraphs, `Formation : ${about.education}`]
    : about.paragraphs;

  return (
    <div data-ink-water className="px-[8cqw]">
      <h2
        id="about-title"
        data-ink-write
        className="w-fit font-sf text-[clamp(1.125rem,1.6cqw,1.5rem)] font-bold tracking-[-0.02em]"
      >
        {about.title}
      </h2>
      <p
        data-ink-write
        className="mt-[clamp(1.25rem,4svh,2.5rem)] max-w-[17ch] font-sf text-[clamp(2rem,min(6.4cqw,12svh),7rem)] leading-[0.98] font-extrabold tracking-[-0.055em] text-balance"
      >
        {about.lead}
      </p>
      <div className="mt-[clamp(1.5rem,6svh,4rem)] grid gap-x-[5cqw] gap-y-5 text-[clamp(1rem,1.5cqw,1.375rem)] leading-[1.5] @3xl:grid-cols-2">
        {paragraphs.map((paragraph) => (
          <p key={paragraph} data-ink-write className="max-w-[46ch] text-pretty">
            {paragraph}
          </p>
        ))}
      </div>
    </div>
  );
}
