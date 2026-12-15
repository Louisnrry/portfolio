import { Depths } from "@/components/sections/Depths";
import { Hero } from "@/components/sections/Hero";
import { getProjects } from "@/lib/projects";

export default function Home() {
  const projects = getProjects().map(({ slug, title, summary, highlight }) => ({
    slug,
    title,
    summary,
    highlight,
  }));
  return (
    // Conteneur nécessaire : l'épinglage (GSAP) déplace la <section> de Hero dans un élément à
    // lui ; sans parent stable, React plante en quittant la page
    <div>
      <Hero />
      <Depths projects={projects} />
    </div>
  );
}
