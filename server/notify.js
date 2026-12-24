/**
 * Aviso a la tienda por correo (Resend, https://resend.com).
 *
 * Variables:
 *   RESEND_API_KEY     llave de Resend (solo en el servidor)
 *   NOTIFY_EMAIL_TO    correo de la tienda; varios separados por coma
 *   NOTIFY_EMAIL_FROM  remitente verificado en Resend
 *                      (por defecto onboarding@resend.dev, que solo envía al
 *                      correo dueño de la cuenta de Resend)
 *
 * Sin RESEND_API_KEY o sin NOTIFY_EMAIL_TO el aviso solo queda en el log, sin
 * datos personales.
 */

const DEFAULT_FROM = 'Concept Gallery <onboarding@resend.dev>';

export function notifierFromEnv(env = process.env) {
  const apiKey = env.RESEND_API_KEY ?? '';
  const to = (env.NOTIFY_EMAIL_TO ?? '')
    .split(',')
    .map((address) => address.trim())
    .filter(Boolean);
  const from = env.NOTIFY_EMAIL_FROM || DEFAULT_FROM;
  const apiBase = (env.RESEND_API_BASE ?? 'https://api.resend.com').replace(/\/+$/, '');

  return async function notify({ subject, text }) {
    if (!apiKey || !to.length) {
      console.log(`[aviso] (sin correo configurado) ${subject}`);
      return { sent: false };
    }

    const response = await fetch(`${apiBase}/emails`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, text }),
      signal: AbortSignal.timeout(4000),
    });

    if (!response.ok) {
      const detail = await response.text().catch(() => '');
      throw new Error(`resend ${response.status} ${detail.slice(0, 200)}`);
    }
    return { sent: true };
  };
}
