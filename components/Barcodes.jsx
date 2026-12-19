'use client';
// Personal barcode wallet: codes are kept only in this phone's browser storage (never sent to the server).
import { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import { useLang } from './Lang.jsx';

const KEY = 'sus-barcodes';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const save = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; } };

function Code({ item, big }) {
  const ref = useRef(null);
  const [err, setErr] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    setErr(false);
    try {
      if (item.type === 'QR') {
        QRCode.toString(item.value, { type: 'svg', margin: 1, width: big ? 320 : 200 }, (e, svg) => { if (e) setErr(true); else el.innerHTML = svg; });
      } else {
        el.innerHTML = '<svg></svg>';
        JsBarcode(el.firstChild, item.value, { format: item.type, displayValue: true, height: big ? 140 : 80, width: big ? 3 : 2, margin: 10, fontSize: big ? 22 : 16 });
      }
    } catch { setErr(true); }
  }, [item, big]);
  return err ? <p className="bc-err">⚠️</p> : <div ref={ref} className="bc-img" />;
}

export default function Barcodes() {
  const { t } = useLang();
  const [list, setList] = useState([]);
  const [name, setName] = useState('');
  const [value, setValue] = useState('');
  const [type, setType] = useState('CODE128');
  const [show, setShow] = useState(null);
  const [scan, setScan] = useState(false);
  const [canScan, setCanScan] = useState(false);
  const [msg, setMsg] = useState('');
  const [editing, setEditing] = useState(null);
  const video = useRef(null);

  useEffect(() => { setList(load()); setCanScan('BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia); }, []);

  useEffect(() => {
    if (!scan) return undefined;
    let stream; let stop = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        video.current.srcObject = stream; await video.current.play();
        const det = new window.BarcodeDetector();
        while (!stop) {
          const found = await det.detect(video.current).catch(() => []);
          if (found[0]) {
            const f = found[0];
            setValue(f.rawValue);
            setType(f.format === 'qr_code' ? 'QR' : f.format === 'code_39' ? 'CODE39' : 'CODE128');
            setScan(false); break;
          }
          await new Promise((r) => setTimeout(r, 250));
        }
      } catch { setMsg(t.bcNoCamera); setScan(false); }
    })();
    return () => { stop = true; stream?.getTracks().forEach((x) => x.stop()); };
  }, [scan, t]);

  const add = (e) => {
    e.preventDefault();
    const v = value.trim(); if (!v) return;
    if (type === 'CODE39' && !/^[0-9A-Z .$/+%-]+$/.test(v)) { setMsg(t.bcBad39); return; }
    if (type === 'CODE128' && /[^\x00-\x7F]/.test(v)) { setMsg(t.bcBad128); return; }
    const item = { id: editing || Date.now(), name: name.trim() || v, value: v, type };
    const next = editing ? list.map((x) => (x.id === editing ? item : x)) : [...list, item];
    if (!save(next)) { setMsg(t.bcNoSave); return; }
    setList(next); setName(''); setValue(''); setMsg(''); setEditing(null);
  };
  const edit = (it) => { setEditing(it.id); setName(it.name); setValue(it.value); setType(it.type); setMsg(''); setTimeout(() => document.getElementById('bc-form')?.scrollIntoView({ behavior: 'smooth' }), 50); };
  const cancelEdit = () => { setEditing(null); setName(''); setValue(''); setMsg(''); };
  const remove = (id) => { if (!window.confirm(t.bcConfirm)) return; const next = list.filter((x) => x.id !== id); save(next); setList(next); };

  return (
    <section className="tool barcodes">
      <h2>{t.bcTitle}</h2>
      <p className="tool-note">{t.bcIntro}</p>
      {list.length ? (
        <ul className="bc-list">
          {list.map((it) => (
            <li key={it.id}>
              <button type="button" className="bc-card" onClick={() => setShow(it)} aria-label={`${t.bcShow}: ${it.name}`}>
                <strong>{it.name}</strong>
                <Code item={it} />
              </button>
              <div className="bc-side">
              <button type="button" className="bc-edit" onClick={() => edit(it)} aria-label={`${t.bcEdit}: ${it.name}`}>✏️</button>
              <button type="button" className="bc-del" onClick={() => remove(it.id)} aria-label={`${t.bcDelete}: ${it.name}`}>🗑</button>
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="muted">{t.bcEmpty}</p>}
      <form id="bc-form" className={`bc-form${editing ? ' editing' : ''}`} onSubmit={add}>
        {editing ? <p className="bc-editing">✏️ {t.bcEditing}</p> : null}
        <label>{t.bcName}<input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.bcNamePh} maxLength={40} /></label>
        <label>{t.bcValue}<input value={value} onChange={(e) => setValue(e.target.value)} placeholder="123456789" maxLength={200} autoCapitalize="characters" /></label>
        <label>{t.bcType}
          <select value={type} onChange={(e) => setType(e.target.value)}>
            <option value="CODE128">Code 128</option>
            <option value="CODE39">Code 39</option>
            <option value="QR">QR</option>
          </select>
        </label>
        <div className="bc-actions">
          {canScan ? <button type="button" onClick={() => setScan(true)}>📷 {t.bcScan}</button> : null}
          <button type="submit" disabled={!value.trim()}>{editing ? t.bcUpdate : t.bcAdd}</button>
          {editing ? <button type="button" className="ghost" onClick={cancelEdit}>{t.bcCancel}</button> : null}
        </div>
        {msg ? <p className="bc-msg">{msg}</p> : null}
      </form>
      <p className="tool-note">🔒 {t.bcPrivacy}</p>
      {scan ? (
        <div className="bc-overlay" role="dialog" aria-modal="true">
          <video ref={video} playsInline muted className="bc-video" />
          <button type="button" onClick={() => setScan(false)}>{t.bcClose}</button>
        </div>
      ) : null}
      {show ? (
        <div className="bc-overlay bc-full" role="dialog" aria-modal="true" onClick={() => setShow(null)}>
          <strong>{show.name}</strong>
          <Code item={show} big />
          <p>{t.bcTapClose}</p>
        </div>
      ) : null}
    </section>
  );
}
