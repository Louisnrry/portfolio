import { HeroFlower } from "@/components/sections/HeroFlower";
import { site } from "@/data/site";

export default function Home() {
  return (
    <section
      aria-labelledby="hero-title"
      className="grid min-h-svh place-items-center px-6 py-[6svh]"
    >
      {/* Titre pour les lecteurs d'écran : la page ne montre que la fleur pour l'instant */}
      <h1 id="hero-title" className="sr-only">
        {site.name}
      </h1>
      <HeroFlower maxHeight="88svh" />
    </section>
  );
}
