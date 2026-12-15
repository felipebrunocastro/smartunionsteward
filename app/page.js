import { listContracts } from '../lib/packs.js';
import Home from '../components/Home.jsx';

export default function Page() {
  return <Home contracts={listContracts()} />;
}
