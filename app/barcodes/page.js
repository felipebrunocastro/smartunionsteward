'use client';
import { Header } from '../../components/Chrome.jsx';
import Barcodes from '../../components/Barcodes.jsx';

// A clean page with nothing but the person's own barcodes (kept only on their phone).
export default function BarcodesPage() {
  return (
    <div className="page bc-page">
      <Header backHref="/" />
      <main className="wrap"><Barcodes /></main>
    </div>
  );
}
