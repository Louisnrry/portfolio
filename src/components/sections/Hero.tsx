import { site } from "@/data/site";

import { HeroFlower } from "./HeroFlower";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative grid min-h-svh items-center gap-8 px-6 py-16 md:grid-cols-[1fr_auto] md:px-12 lg:px-20"
    >
      <div className="relative z-10 flex flex-col gap-6">
        <h1
          id="hero-title"
          className="font-display text-5xl leading-none tracking-tight sm:text-7xl lg:text-8xl"
        >
          {site.name}
        </h1>
        {site.title && <p className="text-xl text-ink-60 sm:text-2xl">{site.title}</p>}
        {site.tagline && <p className="max-w-prose text-ink-60">{site.tagline}</p>}
        <nav aria-label="Accès rapide" className="flex flex-wrap gap-6 pt-2">
          {site.nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="border-b border-current pb-1 transition-colors duration-(--duration-fast) hover:text-ink-60"
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>

      <HeroFlower className="mx-auto h-[70svh] max-h-[900px] md:h-[88svh]" />
    </section>
  );
}
