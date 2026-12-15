'use client';
import { useLang } from './Lang.jsx';

export default function Faq({ faq, onPick }) {
  const { t, lang } = useLang();
  const topics = [...new Set(faq.map((f) => f.topic))];
  return (
    <div className="browse">
      {topics.map((tp) => (
        <details key={tp} open={tp === topics[0]}>
          <summary><b>{t.topics[tp] || tp}</b></summary>
          {faq.filter((f) => f.topic === tp).map((f) => (
            <button key={f.id} type="button" className="sec" onClick={() => onPick(f)}><span className="sec-t">{f.q[lang] || f.q.en}</span><span className="sec-p">→</span></button>
          ))}
        </details>
      ))}
    </div>
  );
}
