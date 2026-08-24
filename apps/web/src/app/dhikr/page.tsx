import { Plus } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Button } from '@/components/ui';
import { DhikrCatalogCard, DhikrFocusCard, DhikrRoutineCard, ReminderSummaryCard } from '@/components/domain/dhikr';

export default function DhikrPage() {
  return <AppShell activePath="/dhikr" rightPanel={<ReminderSummaryCard />}><PageHeader title="Zikir" description="Zikirlerini sakin bir odakta takip et." action={<Button variant="secondary" disabled><Plus size={17} /> Özel Zikir Oluştur</Button>} /><section aria-labelledby="focus-title"><span className="eyebrow" id="focus-title">Günlük odak</span><DhikrFocusCard /></section><section className="section-block"><div className="section-heading"><h2>Zikirler</h2><span>Doğrulanmış katalog</span></div><div className="catalog-grid"><DhikrCatalogCard title="Sübhânallah" arabic="سُبْحَانَ اللَّهِ" /><DhikrCatalogCard title="Elhamdülillah" arabic="الْحَمْدُ لِلَّهِ" /></div></section><section className="section-block"><h2>Rutinler</h2><DhikrRoutineCard /></section></AppShell>;
}
