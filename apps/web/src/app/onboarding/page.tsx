import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Card } from '@/components/ui';

export default function OnboardingPage() {
  return <AppShell activePath="/profile"><PageHeader title="Profil Kurulumu" description="Kayıtlı hesabınız için sosyal profil bilgilerini tamamlayın." /><Card className="side-card"><p>Profil kurulumu gerekiyorsa güvenli form otomatik olarak açılır.</p></Card></AppShell>;
}
