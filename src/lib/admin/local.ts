import { headers } from "next/headers";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Le back-office écrit dans le repo : il n'est ouvert que depuis l'ordinateur qui lance
 * `pnpm dev`. Le serveur de dev est aussi joignable depuis le réseau (test sur téléphone),
 * mais à une autre adresse que localhost. À vérifier dans chaque page et chaque action.
 */
export async function isLocalRequest() {
  const host = (await headers()).get("host") ?? "";
  return process.env.NODE_ENV === "development" && LOCAL_HOSTS.has(host.replace(/:\d+$/, ""));
}
