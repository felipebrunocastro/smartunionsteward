'use client';
// Play an answer: Felipe's ElevenLabs voice when available, otherwise the phone's own voice.
const LOCALE = { en: 'en-US', es: 'es-US', pt: 'pt-BR' };
let current = null;

export function stopSpeaking() {
  if (current?.audio) { current.audio.pause(); current.audio = null; }
  try { window.speechSynthesis?.cancel(); } catch { /* ignore */ }
  const done = current?.onEnd; current = null; done?.();
}

function browserVoice(text, lang, me) {
  if (!('speechSynthesis' in window)) { stopSpeaking(); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LOCALE[lang] || 'en-US';
  u.onend = () => { if (current === me) stopSpeaking(); };
  window.speechSynthesis.speak(u);
}

export async function speak(text, lang, onEnd) {
  stopSpeaking();
  const me = { onEnd }; current = me;
  try {
    const res = await fetch('/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang }) });
    const data = await res.json().catch(() => ({}));
    if (current !== me) return;
    if (!res.ok || !data.url) throw new Error('fallback');
    const audio = new Audio(data.url); me.audio = audio;
    audio.onended = () => { if (current === me) stopSpeaking(); };
    await audio.play();
  } catch {
    if (current === me) browserVoice(text, lang, me);
  }
}

export function recognizer(lang) {
  const R = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  if (!R) return null;
  const r = new R(); r.lang = LOCALE[lang] || 'en-US'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = false;
  return r;
}
