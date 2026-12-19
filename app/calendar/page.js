import { listContracts } from '../../lib/packs.js';
import Calendar from '../../components/Calendar.jsx';

export const metadata = { title: 'Holiday calendar | Smart Union Steward' };

export default function CalendarPage() {
  const contracts = listContracts().map((c) => ({ slug: c.slug, employer: c.employer, location: c.location || '' }));
  return <Calendar contracts={contracts} />;
}
