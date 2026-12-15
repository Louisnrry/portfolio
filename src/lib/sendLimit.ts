const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** Par visiteur : de quoi se corriger ou compléter son message, pas plus. */
const PER_VISITOR = { max: 3, window: 10 * MINUTE };
/** Tous visiteurs confondus, sous le quota gratuit de Resend (100 e-mails par jour). */
const MAX_PER_DAY = 50;

/** Envois acceptés depuis 24 h : jamais plus de MAX_PER_DAY, donc rien à purger à part. */
let sends: { ip: string; at: number }[] = [];

/**
 * Limite les envois du formulaire de contact (ADR 0005). Compteur en mémoire : il suppose un
 * seul processus serveur (VPS) et repart de zéro au redémarrage.
 * @returns false si la limite est atteinte ; sinon, l'envoi est compté.
 */
export function allowSend(ip: string, now = Date.now()) {
  sends = sends.filter((send) => now - send.at < DAY);
  const recent = sends.filter((send) => send.ip === ip && now - send.at < PER_VISITOR.window);
  if (sends.length >= MAX_PER_DAY || recent.length >= PER_VISITOR.max) return false;
  sends.push({ ip, at: now });
  return true;
}

/**
 * Adresse IP du visiteur : la dernière de `x-forwarded-for`, celle qu'ajoute notre serveur web.
 * Les précédentes viennent du visiteur, qui peut y écrire n'importe quoi.
 */
export function visitorIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "inconnue";
}
