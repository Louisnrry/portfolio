import { notFound } from "next/navigation";
import { Suspense } from "react";

import { SkillsEditor } from "@/components/admin/SkillsEditor";
import { isLocalRequest } from "@/lib/admin/local";
import { readContent } from "@/lib/admin/repo";
import { parseSkills, SKILLS_FILE } from "@/lib/admin/skills";

async function Editor() {
  if (!(await isLocalRequest())) notFound();
  // Lu sur le disque à chaque visite, pour partir du dernier texte enregistré
  return <SkillsEditor initial={parseSkills(await readContent(SKILLS_FILE))} />;
}

export default function SkillsAdminPage() {
  return (
    <Suspense fallback={<p>Chargement…</p>}>
      <Editor />
    </Suspense>
  );
}
