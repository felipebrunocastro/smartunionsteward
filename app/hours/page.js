import { listContracts, getPack } from '../../lib/packs.js';
import { OT_RULES, SHIFTS } from '../../lib/hours.js';
import Hours from '../../components/Hours.jsx';

export const metadata = { title: 'My hours | Smart Union Steward' };

// A clean page for the person's own clock-in / clock-out log (kept only on their phone).
export default function HoursPage() {
  const contracts = listContracts().map((c) => {
    const p = getPack(c.slug); const w = p.tools?.wages;
    return {
      slug: c.slug, employer: c.employer, location: c.location || '',
      rule: OT_RULES[c.slug] || { daily: null, weekly: 40, breakMin: 30, note: null },
      shifts: SHIFTS[c.slug] || [],
      grievance: p.tools?.grievance || null,
      effective: w?.effective || [],
      rows: (w?.rows || []).map((r) => ({ label: [r.deptName || r.dept, r.job].filter(Boolean).join(' · '), rates: r.rates })),
    };
  });
  return <Hours contracts={contracts} />;
}
