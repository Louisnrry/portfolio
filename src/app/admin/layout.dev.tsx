import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PublishPanel } from "@/components/admin/PublishPanel";
import { isLocalRequest } from "@/lib/admin/local";
import { pendingCommits } from "@/lib/admin/repo";

export const metadata: Metadata = { title: "Back-office" };

/** Une entrée par type de contenu modifiable (voir docs/11-back-office.md pour en ajouter). */
const sections = [
  { label: "Compétences", href: "/admin/competences" },
  { label: "Projets", href: "/admin/projets" },
];

async function Publish() {
  if (!(await isLocalRequest())) notFound();
  return <PublishPanel commits={await pendingCommits()} />;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-[1500px] px-5 pb-16 sm:px-10">
      <header className="flex flex-wrap items-center gap-x-8 gap-y-3 border-b border-ink py-5">
        <p className="font-sf text-xl font-extrabold tracking-[-0.04em]">Back-office</p>
        <nav aria-label="Contenus" className="flex gap-5">
          {sections.map(({ label, href }) => (
            <Link key={href} href={href} className="underline underline-offset-4">
              {label}
            </Link>
          ))}
        </nav>
        <a href="/" target="_blank" className="text-ink-60 hover:text-ink sm:ml-auto">
          Voir le site ↗
        </a>
        <Suspense>
          <Publish />
        </Suspense>
      </header>
      <main className="pt-10">{children}</main>
    </div>
  );
}
