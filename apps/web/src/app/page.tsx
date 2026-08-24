import { Image as ImageIcon, Smile } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Avatar, Button, Card, Tabs } from '@/components/ui';
import { PrayerTimesCard, ReflectionCard, SuggestedAccountsCard } from '@/components/domain/feed-panels';
import { demoPosts, PostCard } from '@/components/domain/post-card';

export default function FeedPage() {
  const rightPanel = <><PrayerTimesCard /><SuggestedAccountsCard /><ReflectionCard /></>;
  return <AppShell activePath="/" rightPanel={rightPanel}><PageHeader title="Ana Sayfa" description="Sakin bir akış, seçtiğin hesaplardan paylaşımlar." /><Tabs selected="following" items={[{ id: 'for-you', label: 'Senin İçin' }, { id: 'following', label: 'Takip Ettiklerin' }]} /><Card className="composer"><Avatar name="Demo Kullanıcı" /><span>Bir şey paylaş...</span><div className="composer__actions"><button aria-label="Medya ekle" title="Medya ekle" disabled><ImageIcon size={20} /></button><button aria-label="Emoji ekle" title="Emoji ekle" disabled><Smile size={20} /></button><Button disabled>Paylaş</Button></div><small>W1 görsel demosu · paylaşım gönderilmez</small></Card><section className="feed-list" aria-label="Demo paylaşımlar">{demoPosts.map((post) => <PostCard key={post.username + post.timestamp} post={post} />)}</section></AppShell>;
}
