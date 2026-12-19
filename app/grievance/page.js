import { listContracts, getPack } from '../../lib/packs.js';
import Grievance from '../../components/Grievance.jsx';

export const metadata = { title: 'Prepare a grievance | Smart Union Steward' };

// Grievance preparation for the worker to hand to their union steward.
export default function GrievancePage() {
  const contracts = listContracts().map((c) => {
    const p = getPack(c.slug);
    return { slug: c.slug, employer: c.employer, location: c.location || '', union: p.meta.union || '', grievance: p.tools?.grievance || null };
  });
  return <Grievance contracts={contracts} />;
}
