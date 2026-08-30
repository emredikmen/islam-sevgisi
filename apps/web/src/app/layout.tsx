import type { Metadata } from 'next';
import { Geist } from 'next/font/google';
import { AuthProvider } from '@/auth/auth-provider';
import { OnboardingDialog } from '@/components/auth/onboarding-dialog';
import { ModerationCapabilityProvider } from '@/moderation/moderation-capabilities';
import './globals.css';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist' });

export const metadata: Metadata = {
  title: 'İslam Sevgisi',
  description: 'Sosyal paylaşım, Kur’an okuma ve manevi pratikler için sakin bir dijital alan.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" className={geist.variable}>
      <body><AuthProvider><ModerationCapabilityProvider>{children}<OnboardingDialog /></ModerationCapabilityProvider></AuthProvider></body>
    </html>
  );
}
