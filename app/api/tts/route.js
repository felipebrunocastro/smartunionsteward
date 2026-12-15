import { allow, clientIp } from '../../../lib/limits.js';
import { cookieOk } from '../../../lib/admin.js';
import { voiceOn, cleanForSpeech, cached, synthesize } from '../../../lib/voice.js';

export const runtime = 'nodejs';
export const maxDuration = 30;
export const dynamic = 'force-dynamic';

// New (not yet stored) clips spend ElevenLabs credits, so they have their own limits:
// per person, and for the whole site. Stored clips are free and never counted.
const PER_PERSON = Number(process.env.SUS_TTS_PER_PERSON || 10);
const SITE = Number(process.env.SUS_TTS_DAILY || 20);

export async function POST(req) {
  if (!voiceOn()) return Response.json({ error: 'off' }, { status: 503 });
  let body; try { body = await req.json(); } catch { return Response.json({ error: 'bad' }, { status: 400 }); }
  const lang = ['en', 'es', 'pt'].includes(body?.lang) ? body.lang : 'en';
  const text = cleanForSpeech(body?.text);
  if (!text) return Response.json({ error: 'bad' }, { status: 400 });
  const hit = await cached(lang, text);
  if (hit) return Response.json({ url: hit, cached: true });
  if (!cookieOk(req)) {
    const me = await allow(clientIp(req), { bucket: 'tts:', perPerson: PER_PERSON });
    if (!me.ok) return Response.json({ error: 'limit' }, { status: 429 });
    const site = await allow('site', { bucket: 'ttsall:', perPerson: SITE });
    if (!site.ok) return Response.json({ error: 'limit' }, { status: 429 });
  }
  try {
    return Response.json({ url: await synthesize(lang, text) });
  } catch (e) {
    console.error('tts failed', e?.message);
    return Response.json({ error: 'tts' }, { status: 502 });
  }
}
