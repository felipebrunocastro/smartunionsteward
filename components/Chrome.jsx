'use client';
import Link from 'next/link';
import { useLang, LangSwitch } from './Lang.jsx';

export function Header({ backHref }) {
  const { t } = useLang();
  return (
    <header className="top">
      <Link href="/" className="brand" aria-label="Smart Union Steward">
        <img src="/mascot/neutral.webp" alt="" width="40" height="40" />
        <span><b>Smart Union</b> Steward</span>
      </Link>
      <div className="top-right">
        {backHref ? <Link className="back" href={backHref}>{t.back}</Link> : null}
        <LangSwitch />
      </div>
    </header>
  );
}

export function Footer() {
  const { t } = useLang();
  return (
    <footer className="foot">
      <div className="stripe" aria-hidden="true" />
      <p><strong>{t.disclaimerTitle}.</strong> {t.disclaimer}</p>
      <p className="tiny"><Link href="/request">{t.request}</Link> · <Link href="/terms">{t.terms}</Link> · <Link href="/privacy">{t.privacy}</Link> · smartunionsteward.com</p>
      <p className="tiny">© {new Date().getFullYear()} SmartUnion Steward<br /><span className="made">Made by Castro Visual Studio Solutions</span></p>
    </footer>
  );
}
