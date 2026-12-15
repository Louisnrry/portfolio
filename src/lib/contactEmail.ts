/** Expéditeur de test de Resend : écrit seulement à l'adresse du compte, sans nom de domaine. */
const DEFAULT_FROM = "Portfolio <onboarding@resend.dev>";

/**
 * Envoie un message du formulaire de contact à Louis par Resend (ADR 0005). Serveur
 * uniquement : la clé et l'adresse viennent des variables d'environnement (.env.example).
 * @returns false si le message n'est pas parti.
 */
export async function sendContactEmail(message: { name: string; email: string; task: string }) {
  const { RESEND_API_KEY, CONTACT_EMAIL, CONTACT_FROM } = process.env;
  if (!RESEND_API_KEY || !CONTACT_EMAIL) {
    console.error("Contact : RESEND_API_KEY ou CONTACT_EMAIL manque (voir .env.example).");
    return false;
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: CONTACT_FROM || DEFAULT_FROM,
        to: [CONTACT_EMAIL],
        // « Répondre » écrit directement au visiteur
        reply_to: message.email,
        subject: `Portfolio : message de ${message.name.replace(/\s+/g, " ")}`,
        text: `${message.task}\n\n${message.name}\n${message.email}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) console.error(`Contact : Resend a répondu ${response.status}.`);
    return response.ok;
  } catch (error) {
    console.error("Contact : Resend injoignable.", error);
    return false;
  }
}
