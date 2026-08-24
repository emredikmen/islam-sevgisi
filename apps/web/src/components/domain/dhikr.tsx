'use client';

import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Card } from '@/components/ui';

export function DhikrFocusCard() {
  const [count, setCount] = useState(18);
  return <Card className="dhikr-focus"><Badge tone="success">Yerel demo sayacı</Badge><h2>Sübhânallah</h2><p className="arabic-text" dir="rtl" lang="ar">سُبْحَانَ اللَّهِ</p><span className="personal-goal">Kişisel hedefin: 33</span><button className="counter" onClick={() => setCount((value) => value + 1)} aria-label="Zikir sayacını artır"><strong>{count}</strong><span>Saymak için tıklayın</span></button><Button variant="ghost" onClick={() => setCount(0)}><RotateCcw size={17} /> Yerel sayacı sıfırla</Button><small>Bu sayaç kaydedilmez ve API’ye gönderilmez.</small></Card>;
}

export function DhikrCatalogCard({ title, arabic }: { title: string; arabic: string }) {
  return <Card className="catalog-card"><h3>{title}</h3><p className="arabic-text arabic-text--small" dir="rtl" lang="ar">{arabic}</p><footer><span>Doğrulanmış katalog kaydı</span><Button variant="ghost" disabled>Başla</Button></footer></Card>;
}

export function DhikrRoutineCard() {
  return <Card className="routine-card"><Badge>Rutin bağlamı</Badge><div><h3>Namaz Sonrası Tesbihat</h3><p>Tekrar sayıları yalnız bu doğrulanmış rutinin adımlarına aittir.</p></div><span>4 adım</span></Card>;
}

export function ReminderSummaryCard() {
  return <Card className="side-card"><div className="card-heading"><h2>Hatırlatıcı</h2><Badge>Demo</Badge></div><p>Pzt · Çar · Cum</p><strong>21:30</strong><small>Bildirim teslimi henüz bağlı değildir.</small></Card>;
}
