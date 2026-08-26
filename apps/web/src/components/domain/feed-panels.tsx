import { Badge, Card } from '@/components/ui';

export function PrayerTimesCard() {
  return <Card className="side-card"><div className="card-heading"><h2>Namaz Vakitleri</h2><Badge>Demo</Badge></div><p className="muted">Konum ve gerçek vakitler W7’de bağlanacak.</p><dl className="prayer-list"><div><dt>Sabah</dt><dd>--:--</dd></div><div className="prayer-list__active"><dt>Öğle</dt><dd>--:--</dd></div><div><dt>Akşam</dt><dd>--:--</dd></div></dl></Card>;
}
