import type { Skill } from "@/data/skills";
import { PATCHES } from "@/lib/skillsTour";

export const SKILLS_FILE = "src/data/skills.json";

/** Une seule ligne, sans toucher aux espaces insécables (ponctuation française). */
const clean = (text: string) => text.replace(/[ \t\r\n]+/g, " ").trim();

/**
 * Vérifie et nettoie les compétences. Il en faut exactement une par patch de neige :
 * l'animation est calée dessus. Lève une erreur lisible sinon.
 */
export function parseSkills(value: unknown): Skill[] {
  if (!Array.isArray(value) || value.length !== PATCHES.length) {
    throw new Error(`Il faut exactement ${PATCHES.length} compétences.`);
  }
  return value.map((item: Partial<Record<keyof Skill, unknown>> | null, i) => {
    const title = typeof item?.title === "string" ? clean(item.title) : "";
    const body = typeof item?.body === "string" ? clean(item.body) : "";
    if (!title || !body) throw new Error(`Compétence ${i + 1} : titre et texte obligatoires.`);
    const drawing = typeof item?.drawing === "string" ? item.drawing : "";
    if (!/^[a-z0-9-]+$/.test(drawing)) throw new Error(`Compétence ${i + 1} : dessin inconnu.`);
    return { title, body, drawing };
  });
}
