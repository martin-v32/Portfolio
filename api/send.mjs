// Receives the letter from the page and emails it, through Resend.
// Set in Vercel, never here: RESEND_API_KEY, the secret key.
import { createHash } from 'node:crypto';

const TO = 'hello@bymartin.dev'; // Cloudflare passes it on to the private inbox
// Mail may only be sent from our own domain; a visitor's address here would be a forgery, and refused.
// So the visitor's name is shown, and their address is the one that gets the reply.
const from = who => `"${who.replace(/["\\<>]/g, '')} via bymartin.dev" <form@bymartin.dev>`;
const answer = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });
const line = (v, max) => (typeof v === 'string' ? v.replace(/[\s\p{Cc}]+/gu, ' ').trim().slice(0, max) : '');

export async function POST(request) {
  const { RESEND_API_KEY } = process.env;
  if (!RESEND_API_KEY) {
    console.error('RESEND_API_KEY is missing');
    return answer(500, { error: 'not set up' });
  }

  // Only the page itself may send.
  let sameSite = false;
  try {
    sameSite = new URL(request.headers.get('origin')).host === request.headers.get('host');
  } catch {}
  if (!sameSite) return answer(403, { error: 'wrong origin' });

  let data;
  try {
    const raw = await request.text();
    if (raw.length > 20000) return answer(413, { error: 'too long' });
    data = JSON.parse(raw);
  } catch {}
  if (!data || typeof data !== 'object') return answer(400, { error: 'unreadable' });

  // People cannot see this field; robots fill it in. They are told it worked.
  if (data.website) return answer(200, { ok: true });

  const name = line(data.name, 80);
  const company = line(data.company, 80);
  const email = line(data.email, 200);
  const message = typeof data.message === 'string' ? data.message.trim().slice(0, 5000) : '';
  if (!(name || company) || !message || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(email)) return answer(400, { error: 'incomplete' });

  const who = [name, company].filter(Boolean).join(' at ');
  const letter = {
    from: from(who),
    to: [TO],
    reply_to: email,
    subject: `Hi Martin, from ${who}`,
    text: `${message}\n\n--\n${who}\n${email}\nSent from bymartin.dev`
  };
  try {
    const sent = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${RESEND_API_KEY}`,
        'content-type': 'application/json',
        // Pressing "Try again" on the same letter never delivers it twice.
        'idempotency-key': createHash('sha256').update(JSON.stringify(letter)).digest('hex')
      },
      body: JSON.stringify(letter),
      signal: AbortSignal.timeout(8000)
    });
    if (sent.ok) return answer(200, { ok: true });
    console.error('Resend refused the letter:', sent.status, (await sent.json().catch(() => ({}))).name);
  } catch (e) {
    console.error('Resend could not be reached:', e.name);
  }
  return answer(502, { error: 'not sent' });
}
