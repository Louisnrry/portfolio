import type { Metadata } from "next";
import Link from "next/link";

import { ContactForm } from "@/components/sections/ContactForm";
import { SiteNav } from "@/components/ui/SiteNav";
import { contact } from "@/data/contact";
import { CONTACT_HASH } from "@/lib/landing";

export const metadata: Metadata = { title: "Contact", description: contact.intro };

/** Page de contact : encre sur papier, sans scène 3D. On y arrive par le menu ou la fin d'« À propos ». */
export default function ContactPage() {
  return (
    <article className="mx-auto max-w-[1500px] px-[8vw] pt-24 pb-28 sm:pt-8">
      <SiteNav />
      <Link data-ink-water href={`/${CONTACT_HASH}`} className="text-lg">
        <span aria-hidden="true">← </span>
        <span className="ink-underline">Retour</span>
      </Link>
      <div className="mt-[12svh] grid gap-x-[7vw] gap-y-16 lg:grid-cols-2">
        <header data-ink-water>
          <h1 className="font-sf text-[clamp(2.75rem,6vw,6rem)] leading-[0.95] font-extrabold tracking-[-0.06em] text-balance">
            {contact.title}
          </h1>
          <p className="mt-8 max-w-[38ch] text-[clamp(1.125rem,1.6vw,1.5rem)] leading-[1.5]">
            {contact.intro}
          </p>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-lg">
            {contact.links.map(({ label, href }) => {
              // Nouvel onglet : le message en cours de saisie n'est pas perdu
              const external = href.startsWith("https:");
              return (
                <li key={href}>
                  <a
                    href={href}
                    {...(external && { target: "_blank", rel: "noopener noreferrer" })}
                    className="font-bold"
                  >
                    <span className="ink-underline">{label}</span>
                    {external && (
                      <>
                        <span aria-hidden="true"> ↗</span>
                        <span className="sr-only"> (nouvel onglet)</span>
                      </>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
        </header>
        <ContactForm />
      </div>
    </article>
  );
}
