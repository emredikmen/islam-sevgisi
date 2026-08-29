import { Badge, Card } from '@/components/ui';

export function PrayerTimesCard() {
  return <Card className="side-card"><div className="card-heading"><h2>Namaz Vakitleri</h2><Badge>Sağlayıcı bekleniyor</Badge></div><p className="muted">Gerçek vakit sağlayıcısı henüz kullanıma hazır değil.</p><a className="button button--secondary" href="/prayer-times">Kıble ve Konum Sayfası</a></Card>;
}
