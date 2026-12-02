import { Hero } from "@/components/sections/Hero";

export default function Home() {
  return (
    <>
      <Hero />

      {/* TODO(contenu) : projets mis en avant (galerie horizontale, docs/10-scroll.md) */}
      <section
        id="projets"
        aria-labelledby="projets-title"
        className="min-h-svh px-6 py-24 md:px-12 lg:px-20"
      >
        <h2 id="projets-title" className="font-display text-4xl">
          Projets
        </h2>
      </section>

      {/* TODO(contenu) : email, LinkedIn, GitHub, CV */}
      <section
        id="contact"
        aria-labelledby="contact-title"
        className="min-h-[60svh] px-6 py-24 md:px-12 lg:px-20"
      >
        <h2 id="contact-title" className="font-display text-4xl">
          Contact
        </h2>
      </section>
    </>
  );
}
