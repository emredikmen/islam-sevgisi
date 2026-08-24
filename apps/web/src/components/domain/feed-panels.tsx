import { Avatar, Badge, Button, Card } from '@/components/ui';

export function PrayerTimesCard() {
  return <Card className="side-card"><div className="card-heading"><h2>Namaz Vakitleri</h2><Badge>Demo</Badge></div><p className="muted">Konum ve gerçek vakitler W7’de bağlanacak.</p><dl className="prayer-list"><div><dt>Sabah</dt><dd>--:--</dd></div><div className="prayer-list__active"><dt>Öğle</dt><dd>--:--</dd></div><div><dt>Akşam</dt><dd>--:--</dd></div></dl></Card>;
}

export function SuggestedAccountsCard() {
  return <Card className="side-card"><h2>Önerilen Hesaplar</h2>{['Selin Demir', 'Can Arslan'].map((name) => <div className="account-row" key={name}><Avatar name={name} size="sm" /><div><strong>{name}</strong><span>Demo profil</span></div><Button variant="secondary" disabled>Takip Et</Button></div>)}</Card>;
}

export function ReflectionCard() {
  return <Card className="side-card reflection"><span className="eyebrow">Günün Molası</span><p>Bugün kendine birkaç sakin dakika ayır.</p><small>Atıfsız, temsili W1 içeriği</small></Card>;
}
