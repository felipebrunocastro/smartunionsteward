// Spoken answers with ElevenLabs. Every clip is stored in Vercel Blob
// under a hash of (voice, model, language, text), so the same answer is paid for once.
import { createHash } from 'node:crypto';
import { put, head } from '@vercel/blob';

// One deep, mature male voice per language (ElevenLabs library voices).
const VOICES = {
  en: process.env.ELEVENLABS_VOICE_EN || 'Aa6nEBJJMKJwJkCx8VU2', // "Quentin - Narrator and Educator" (American)
  es: process.env.ELEVENLABS_VOICE_ES || 'W1hAcdh0RNsPYUA7fkJh', // "El Faraon" (Latin American, deep and warm)
  pt: process.env.ELEVENLABS_VOICE_PT || '5lrBPYY4YvMbKHTo8kvZ', // "Arthur Freeman" (Brazilian, deep and calm)
};
export const voiceFor = (lang) => VOICES[lang] || VOICES.en;
// Use the first model the chosen voice works with.
const MODELS = (process.env.ELEVENLABS_MODEL || 'eleven_flash_v2_5,eleven_turbo_v2_5,eleven_multilingual_v2,eleven_v3').split(',');
export const voiceOn = () => Boolean(process.env.ELEVENLABS_API_KEY && process.env.BLOB_READ_WRITE_TOKEN);

export function cleanForSpeech(text) {
  return String(text || '')
    .replace(/[*_#`>]/g, '')
    .replace(/\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1500);
}

const pathFor = (lang, text) => `tts/${createHash('sha256').update(`${voiceFor(lang)}|${lang}|${text}`).digest('hex').slice(0, 40)}.mp3`;

export async function cached(lang, text) {
  try { const h = await head(pathFor(lang, text)); return h?.url || null; } catch { return null; }
}

async function call(model, lang, text) {
  return fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceFor(lang)}?output_format=mp3_44100_64`, {
    method: 'POST',
    headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({ text, model_id: model, language_code: lang, voice_settings: { stability: 0.5, similarity_boost: 0.8 } }),
    signal: AbortSignal.timeout(25000),
  });
}

export async function synthesize(lang, text) {
  let res; let why = '';
  for (const model of MODELS) {
    res = await call(model.trim(), lang, text);
    if (res.ok) break;
    why = (await res.text()).slice(0, 200);
    if (!/not_fine_tuned|language_code|unsupported/i.test(why)) break;
    console.warn('tts model skipped', model, why.slice(0, 120));
  }
  if (!res.ok) throw new Error(`elevenlabs ${res.status} ${why}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const blob = await put(pathFor(lang, text), buf, { access: 'public', contentType: 'audio/mpeg', addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 31536000 });
  return blob.url;
}
