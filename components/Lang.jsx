'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { STR as BASE, LANGS } from './strings.js';
import { EXTRA } from './strings2.js';

const STR = Object.fromEntries(Object.keys(BASE).map((l) => [l, { ...BASE[l], ...EXTRA[l] }]));

const Ctx = createContext({ lang: 'en', setLang: () => {}, t: STR.en });
export const useLang = () => useContext(Ctx);

export function LangProvider({ children }) {
  const [lang, setLangState] = useState('en');
  useEffect(() => {
    let saved = null;
    try { saved = window.localStorage.getItem('sus-lang'); } catch { /* storage unavailable */ }
    const guess = (navigator.language || 'en').slice(0, 2).toLowerCase();
    const next = STR[saved] ? saved : STR[guess] ? guess : 'en';
    setLangState(next); document.documentElement.lang = next;
  }, []);
  const setLang = (l) => {
    setLangState(l); document.documentElement.lang = l;
    try { window.localStorage.setItem('sus-lang', l); } catch { /* storage unavailable */ }
  };
  return <Ctx.Provider value={{ lang, setLang, t: STR[lang] }}>{children}</Ctx.Provider>;
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <div className="lang" role="group" aria-label="Language">
      {LANGS.map(([code, label]) => (
        <button key={code} type="button" className={code === lang ? 'on' : ''} aria-pressed={code === lang} onClick={() => setLang(code)}>{label}</button>
      ))}
    </div>
  );
}
