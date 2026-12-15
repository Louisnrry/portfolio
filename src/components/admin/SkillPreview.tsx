"use client";

import { useEffect, useRef, useState } from "react";

import { SkillText } from "@/components/sections/SkillText";
import type { Skill } from "@/data/skills";

type Props = { skill: Skill; index: number; label: string; width: number; height: number };

/**
 * Page de compétence à la taille d'un écran donné, réduite pour tenir dans la colonne.
 * Prévient si le texte dépasse : sur la montagne, il serait coupé.
 */
export function SkillPreview({ skill, index, label, width, height }: Props) {
  const frameRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    const text = textRef.current;
    if (!frame || !text) return;
    const measure = () => {
      setScale(frame.clientWidth / width);
      setOverflows(text.offsetHeight > height || text.scrollWidth > text.clientWidth);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(text);
    measure();
    return () => observer.disconnect();
  }, [skill, width, height]);

  return (
    <figure>
      <div
        ref={frameRef}
        aria-hidden="true"
        className="relative overflow-hidden border border-ink-30"
        style={{ aspectRatio: `${width} / ${height}` }}
      >
        <div
          className="@container absolute top-0 left-0 flex origin-top-left flex-col justify-center"
          style={{ width, height, transform: `scale(${scale})` }}
        >
          <div ref={textRef} className="px-[8cqw]">
            <SkillText skill={skill} index={index} />
          </div>
        </div>
      </div>
      <figcaption className="mt-2 text-sm text-ink-60">
        {label}
        {overflows && (
          <strong role="status" className="block text-ink">
            Le texte dépasse de l’écran : raccourcis-le.
          </strong>
        )}
      </figcaption>
    </figure>
  );
}
