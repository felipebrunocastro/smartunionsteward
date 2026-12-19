import './globals.css';
import { LangProvider } from '../components/Lang.jsx';
import Fresh from '../components/Fresh.jsx';

export const metadata = {
  title: 'Smart Union Steward',
  description: 'Ask your union contract in your own language. Every answer points to the article, section and page.',
  icons: { icon: '/icon.png', apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }] },
  applicationName: 'SmartUnion',
  appleWebApp: { capable: true, title: 'SmartUnion', statusBarStyle: 'black-translucent' },
};
export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#101b3b' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body><LangProvider>{children}</LangProvider><Fresh /></body>
    </html>
  );
}
