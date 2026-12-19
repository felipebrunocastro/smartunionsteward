import { listContracts, getPack } from '../../lib/packs.js';
import Attendance from '../../components/Attendance.jsx';

export const metadata = { title: 'My attendance | Smart Union Steward' };

// A clean page for the person's own attendance record (kept only on their phone).
export default function AttendancePage() {
  const contracts = listContracts().map((c) => {
    const a = getPack(c.slug).tools?.attendance;
    return { slug: c.slug, employer: c.employer, location: c.location || '', steps: a?.steps || [], wiseRules: c.slug === 'wise-foods-berwick' };
  });
  return <Attendance contracts={contracts} />;
}
