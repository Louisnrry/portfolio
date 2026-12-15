"use client";

import { useActionState, useEffect, useRef } from "react";

import { sendContact, type ContactState } from "@/app/(site)/contact/actions";
import { InkButtonLabel, inkButton } from "@/components/ui/InkButton";
import { contact } from "@/data/contact";

const INITIAL: ContactState = {
  status: "idle",
  invalid: [],
  values: { name: "", email: "", task: "" },
};

const FIELDS = [
  { name: "name", autoComplete: "name", maxLength: 100 },
  { name: "email", type: "email", autoComplete: "email", maxLength: 200 },
  { name: "task", multiline: true, maxLength: 5000 },
] as const;

/** Filet d'encre sous le champ, plus épais quand on y écrit. */
const control =
  "mt-2 block w-full rounded-none border-b border-ink bg-transparent py-2 text-xl leading-normal outline-none focus:shadow-[0_2px_0_0_var(--color-ink)] md:text-2xl";

/** Formulaire de contact : fonctionne aussi sans JavaScript (Server Action). */
export function ContactForm() {
  const [state, action, pending] = useActionState(sendContact, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);
  const sentRef = useRef<HTMLParagraphElement>(null);

  // Après l'envoi, le focus va au message de confirmation ou au premier champ à corriger
  useEffect(() => {
    if (state.status === "sent") sentRef.current?.focus();
    if (state.status === "invalid") {
      formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
    }
  }, [state]);

  if (state.status === "sent") {
    return (
      <p
        ref={sentRef}
        tabIndex={-1}
        role="status"
        className="max-w-[22ch] font-sf text-3xl leading-[1.1] font-extrabold tracking-[-0.04em] outline-none md:text-4xl"
      >
        {contact.sent}
      </p>
    );
  }

  return (
    // noValidate : nos messages plutôt que les bulles du navigateur
    <form ref={formRef} action={action} noValidate className="flex flex-col gap-9">
      {FIELDS.map((field) => {
        const invalid = state.invalid.includes(field.name);
        const shared = {
          id: field.name,
          name: field.name,
          required: true,
          maxLength: field.maxLength,
          defaultValue: state.values[field.name],
          "aria-invalid": invalid,
          "aria-describedby": invalid ? `${field.name}-error` : undefined,
          className: control,
        };
        return (
          <div key={field.name}>
            <label htmlFor={field.name} className="font-bold">
              {contact.fields[field.name]}
            </label>
            {"multiline" in field ? (
              <textarea {...shared} rows={4} />
            ) : (
              <input
                {...shared}
                type={"type" in field ? field.type : "text"}
                autoComplete={field.autoComplete}
              />
            )}
            {invalid && (
              <p id={`${field.name}-error`} className="mt-3 font-bold">
                {contact.errors[field.name]}
              </p>
            )}
          </div>
        );
      })}
      {/* Champ piège pour les robots */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="website">Site web</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <button type="submit" disabled={pending} className={`${inkButton} text-xl`}>
          <InkButtonLabel>{pending ? contact.pending : contact.submit}</InkButtonLabel>
        </button>
        <p role="alert" className="mt-5 max-w-[42ch] font-bold">
          {state.status === "failed" && contact.errors.failed}
          {state.status === "limited" && contact.errors.limited}
        </p>
      </div>
    </form>
  );
}
