import { Headphones, LockKeyhole } from 'lucide-react';
import { Badge, Card, SearchInput, Tabs } from '@/components/ui';

const surahs = ['Fâtiha', 'Bakara', 'Âl-i İmrân', 'Nisâ'];

export function QuranSideNavigation() {
  return <div className="quran-nav"><SearchInput label="Sure ara" placeholder="Sure ara..." /><Tabs selected="surahs" items={[{ id: 'surahs', label: 'Sureler' }, { id: 'juz', label: 'Cüzler', disabled: true, note: 'Yakında' }]} /><Card><div className="card-heading"><h2>Fihrist</h2><Badge>Demo</Badge></div><ol>{surahs.map((name, index) => <li key={name}><span>{index + 1}</span><strong>{name}</strong></li>)}</ol></Card></div>;
}

export function QuranReadingSurface() {
  return <Card className="quran-surface"><header><Badge>W1 yer tutucu</Badge><h2>Okuma yüzeyi</h2><p>Gerçek sure ve ayet içeriği W5 API entegrasyonunda gösterilecek.</p></header>{[1, 2, 3].map((number) => <div className="ayah-placeholder" key={number}><span className="ayah-number">{number}</span><div dir="rtl" lang="ar" className="arabic-placeholder" aria-label="Arapça ayet metni yer tutucusu"><i /><i className="short" /></div><p>Ayet metni ve doğrulanmış meal API üzerinden burada görüntülenecek.</p></div>)}</Card>;
}

export function QuranAudioPlayer() {
  return <div className="audio-player" aria-label="Sesli okuma kullanılamıyor"><Headphones size={20} /><div><strong>Sesli okuma</strong><span>Kaynak henüz bağlı değil.</span></div><button disabled aria-label="Sesli okumayı oynat"><LockKeyhole size={18} /> Kullanılamıyor</button></div>;
}
