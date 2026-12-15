"use server";

import { headers } from "next/headers";
import { z } from "zod";

import { contact } from "@/data/contact";
import { sendContactEmail } from "@/lib/contactEmail";
import { allowSend, visitorIp } from "@/lib/sendLimit";

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().max(200).pipe(z.email()),
  task: z.string().trim().min(1).max(5000),
});

type Field = keyof z.infer<typeof schema>;

export type ContactState = {
  status: "idle" | "sent" | "failed" | "limited" | "invalid";
  /** Champs à corriger. */
  invalid: Field[];
  /** Texte saisi, rendu au formulaire si le message n'est pas parti. */
  values: Record<Field, string>;
};

const text = (value: FormDataEntryValue | null) => (typeof value === "string" ? value : "");

/** Envoi du formulaire de contact. Public : tout ce qui arrive ici est vérifié. */
export async function sendContact(_: ContactState, form: FormData): Promise<ContactState> {
  const values = {
    name: text(form.get("name")),
    email: text(form.get("email")),
    task: text(form.get("task")),
  };
  const sent: ContactState = {
    status: "sent",
    invalid: [],
    values: { name: "", email: "", task: "" },
  };
  // Champ piège, invisible : seul un robot le remplit. On lui répond comme si c'était parti
  if (text(form.get("website"))) return sent;

  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const invalid = (Object.keys(contact.fields) as Field[]).filter((field) =>
      parsed.error.issues.some((issue) => issue.path[0] === field),
    );
    return { status: "invalid", invalid, values };
  }
  if (!allowSend(visitorIp(await headers()))) return { status: "limited", invalid: [], values };

  const ok = await sendContactEmail(parsed.data);
  return ok ? sent : { status: "failed", invalid: [], values };
}
