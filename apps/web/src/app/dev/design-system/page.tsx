import { Bell, Heart } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Avatar, Badge, Button, Card, Dialog, EmptyState, ErrorState, IconButton, Input, OfficialBadge, SearchInput, Skeleton, Tabs, Textarea, Toast, VerifiedBadge } from '@/components/ui';
import { notFound } from 'next/navigation';

export default function DesignSystemPage() {
  if (!isDesignSystemAvailable()) notFound();
  return <AppShell activePath="" layout="wide"><PageHeader title="Design System v1" description="Geçici W1 geliştirme vitrini; production navigasyonunda bağlantısı yoktur." /><section className="showcase"><Card><h2>Butonlar ve rozetler</h2><div className="showcase-row"><Button>Birincil</Button><Button variant="secondary">İkincil</Button><Button variant="ghost">Şeffaf</Button><IconButton label="Bildirimler"><Bell size={18} /></IconButton><Badge>Etiket</Badge><VerifiedBadge /><OfficialBadge /></div></Card><Card><h2>Form alanları</h2><Input id="demo-name" label="Görünen ad" placeholder="Adın" /><SearchInput placeholder="Ara..." /><Textarea id="demo-note" label="Not" /></Card><Card><h2>Sekmeler ve yükleme</h2><Tabs selected="one" items={[{ id: 'one', label: 'Seçili' }, { id: 'two', label: 'İkinci' }]} /><Skeleton className="skeleton--line" /><Skeleton className="skeleton--line skeleton--short" /></Card><div className="showcase-grid"><EmptyState title="Henüz içerik yok" description="İçerikler bağlandığında burada gösterilecek." action={<Heart size={22} />} /><ErrorState /></div><div className="showcase-row"><Toast tone="success">İşlem tamamlandı.</Toast><Toast tone="info">Bilgilendirme mesajı.</Toast><Avatar name="Demo Kullanıcı" size="lg" /></div><Dialog title="Örnek iletişim kutusu"><p>Gelecekteki onay akışları için erişilebilir temel yüzey.</p></Dialog></section></AppShell>;
}

export function isDesignSystemAvailable(environment = process.env.NODE_ENV) {
  return environment !== 'production';
}
