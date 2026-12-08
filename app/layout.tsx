import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './styles.css';

const inter = localFont({ src: './fonts/Inter.ttf', variable: '--font-inter', display: 'swap', weight: '100 900' });
const manrope = localFont({ src: './fonts/Manrope.ttf', variable: '--font-manrope', display: 'swap', weight: '200 800' });
const plexMono = localFont({ src: './fonts/IBMPlexMono-Medium.ttf', variable: '--font-plex-mono', display: 'swap', weight: '500' });

export const metadata: Metadata = {
  title: 'Acrevo | Farm Management',
  applicationName: 'Acrevo',
  description: 'Every acre, accounted for. Fields, crops, inventory and equipment in one clear system.',
  icons: { icon: '/brand/acrevo-app-icon.svg', apple: '/brand/acrevo-app-icon-256.png' },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en-CA" className={`${inter.variable} ${manrope.variable} ${plexMono.variable}`}><body>{children}</body></html>;
}
