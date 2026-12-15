// Thin wrapper around the Gemini API. The key stays on the server.
import { GoogleGenAI } from '@google/genai';

export const MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
export const hasKey = () => Boolean(process.env.GEMINI_API_KEY);

let client;
let lastErr = null;
export const lastError = () => lastErr;
function ai() {
  if (!client) {
    const opts = { apiKey: process.env.GEMINI_API_KEY };
    if (process.env.GEMINI_BASE_URL) opts.httpOptions = { baseUrl: process.env.GEMINI_BASE_URL };
    client = new GoogleGenAI(opts);
  }
  return client;
}

export function parseJson(text) {
  if (!text) return null;
  const cleaned = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  try { return JSON.parse(cleaned); } catch { /* fall through */ }
  const a = cleaned.indexOf('{'); const b = cleaned.lastIndexOf('}');
  if (a >= 0 && b > a) { try { return JSON.parse(cleaned.slice(a, b + 1)); } catch { /* not JSON */ } }
  return null;
}

export async function askJson({ system, user, schema, maxOutputTokens = 900 }) {
  let res;
  try {
    res = await ai().models.generateContent({
    model: MODEL,
    contents: user,
    config: {
      systemInstruction: system,
      temperature: 0.1,
      maxOutputTokens,
      responseMimeType: 'application/json',
      responseJsonSchema: schema,
    },
    });
  } catch (e) {
    lastErr = String(e?.message || e).slice(0, 400);
    throw e;
  }
  const out = parseJson(res.text);
  if (!out) lastErr = `unparseable reply: ${String(res.text).slice(0, 200)}`;
  return out;
}
