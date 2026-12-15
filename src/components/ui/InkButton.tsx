import clsx from "clsx";

/** À mettre sur le lien ou le bouton qui contient un <InkButtonLabel>. */
export const inkButton =
  "group/ink relative isolate inline-flex w-fit items-center px-[1.4em] py-[0.85em] font-sf font-bold tracking-[-0.02em] text-paper focus-visible:outline-ink";

/** Intérieur d'un bouton : coup de pinceau plein, aux bords irréguliers, qui s'étire au survol. */
export function InkButtonLabel({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span
        aria-hidden="true"
        className={clsx(
          "absolute inset-0 -z-10 origin-left bg-ink",
          "[mask:url(/ink/button.svg)_0_0/100%_100%_no-repeat]",
          "transition-transform duration-(--duration-fast) ease-ink",
          "group-hover/ink:scale-x-[1.07] group-focus-visible/ink:scale-x-[1.07]",
        )}
      />
      {children}
      <span
        aria-hidden="true"
        className="ml-[0.5em] transition-transform duration-(--duration-fast) ease-ink group-hover/ink:translate-x-1"
      >
        →
      </span>
    </>
  );
}
