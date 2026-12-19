'use client';
// When the phone brings the site back from the background (or the home-screen app reopens),
// check whether a newer version was published and, if so, reload once so new tools show up.
import { useEffect } from 'react';

const MINE = process.env.NEXT_PUBLIC_BUILD_ID || 'dev';

export default function Fresh() {
  useEffect(() => {
    if (MINE === 'dev') return undefined;
    let busy = false;
    const check = async () => {
      if (busy || document.visibilityState !== 'visible') return;
      busy = true;
      try {
        const r = await fetch('/api/version', { cache: 'no-store' });
        const { v } = await r.json();
        if (v && v !== 'dev' && v !== MINE) {
          const key = `sus-reloaded-${v}`;
          if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, '1'); window.location.reload(); }
        }
      } catch { /* offline: try again later */ }
      busy = false;
    };
    check();
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', check);
    window.addEventListener('focus', check);
    return () => { document.removeEventListener('visibilitychange', check); window.removeEventListener('pageshow', check); window.removeEventListener('focus', check); };
  }, []);
  return null;
}
