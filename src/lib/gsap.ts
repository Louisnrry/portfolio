"use client";

/**
 * Point d'enregistrement unique des plugins GSAP.
 * Toujours importer gsap / ScrollTrigger / useGSAP depuis ce fichier.
 */
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export { gsap, ScrollTrigger, useGSAP };
