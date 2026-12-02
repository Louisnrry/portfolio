/**
 * Niveaux d'effets (docs/05-design.md) :
 * - full   : desktop / GPU correct → toute la 3D
 * - lite   : mobile, petit écran ou peu de cœurs CPU → 3D simplifiée
 * - static : prefers-reduced-motion ou WebGL indisponible → images fixes
 */
export type EffectsLevel = "full" | "lite" | "static";

export const EFFECTS_LEVELS: readonly EffectsLevel[] = ["full", "lite", "static"];

export function isEffectsLevel(value: unknown): value is EffectsLevel {
  return typeof value === "string" && (EFFECTS_LEVELS as readonly string[]).includes(value);
}

/**
 * Script inline exécuté dans <head> avant le premier rendu : pose
 * <html data-effects="…"> pour éviter tout flash entre rendu statique et animé.
 * Forçage possible pour les tests : ?effects=full|lite|static
 */
export const effectsLevelScript = `(function(){var d=document.documentElement;try{
var l="full",q=new URLSearchParams(location.search).get("effects");
var rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
var c=document.createElement("canvas"),gl=c.getContext("webgl2")||c.getContext("webgl");
if(rm||!gl)l="static";
else if(matchMedia("(pointer: coarse)").matches||innerWidth<768||(navigator.hardwareConcurrency||8)<=4)l="lite";
if(q==="full"||q==="lite"||q==="static")l=q;
d.dataset.effects=l;}catch(e){d.dataset.effects="static";}})();`;
