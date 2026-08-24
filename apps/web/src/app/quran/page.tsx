import { History } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Badge, Card, Tabs } from '@/components/ui';
import { QuranAudioPlayer, QuranReadingSurface, QuranSideNavigation } from '@/components/domain/quran';

export default function QuranPage() {
  return <AppShell activePath="/quran" layout="wide"><div className="quran-page"><div className="quran-workspace"><PageHeader title="Kur’an-ı Kerim" description="Okuma deneyimi için sakin ve geniş bir çalışma alanı." /><Tabs selected="arabic" items={[{ id: 'both', label: 'Arapça + Meal', disabled: true, note: 'Meal bağlı değil' }, { id: 'arabic', label: 'Arapça' }, { id: 'meal', label: 'Meal', disabled: true, note: 'Yakında' }]} /><Card className="continue-card"><History size={23} /><div><span>Son Okunan · Demo konum</span><strong>Bakara Suresi · 42. Ayet</strong></div><Badge>%18 demo</Badge></Card><QuranReadingSurface /></div><QuranSideNavigation /></div><QuranAudioPlayer /></AppShell>;
}
