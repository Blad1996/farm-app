import type { Metadata } from 'next';
import Workspace from '../workspace';
import AuthGate from '../auth';
import { AppearanceProvider } from '../appearance-provider';

export const metadata: Metadata = { title: 'Sign in | Acrevo', robots: { index: false, follow: false } };

export default function LoginPage() {
  return <AppearanceProvider><AuthGate><Workspace /></AuthGate></AppearanceProvider>;
}
