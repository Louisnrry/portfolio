import { HeroFlower } from "@/components/sections/HeroFlower";
import { site } from "@/data/site";

export default function Home() {
  return (
    <section
      aria-labelledby="hero-title"
      className="grid min-h-svh grid-cols-2 place-items-center gap-4 px-4 py-[6svh] md:px-12"
    >
      {/* Titre pour les lecteurs d'écran : la page ne montre que les fleurs pour l'instant */}
      <h1 id="hero-title" className="sr-only">
        {site.name}
      </h1>
      {/* Deux fois le même dessin : l'original à gauche, le miroir (fleurs vers la droite) à droite */}
      <HeroFlower maxHeight="88svh" />
      <HeroFlower maxHeight="88svh" mirrored />
    </section>
  );
}
