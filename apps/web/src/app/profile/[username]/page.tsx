import { AppShell } from '@/components/shell/app-shell';
import { Avatar, Button, Dropdown, Tabs, VerifiedBadge } from '@/components/ui';
import { demoPosts, PostCard } from '@/components/domain/post-card';

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <AppShell activePath={`/profile/${username}`} layout="wide"><header className="profile-header"><Avatar name="Ahmet Yılmaz" size="lg" /><div className="profile-copy"><div className="profile-title"><h1>Ahmet Yılmaz</h1><VerifiedBadge /></div><span>@{username}</span><p>Okumaya, öğrenmeye ve sakin anları paylaşmaya değer veren demo profil.</p><dl className="social-stats"><div><dt>Takipçi</dt><dd>342</dd></div><div><dt>Takip</dt><dd>128</dd></div></dl></div><div className="profile-actions"><Button disabled>Takip Et</Button><Dropdown label="Profil menüsü"><button disabled>Engelle</button><button disabled>Bildir</button></Dropdown></div></header><Tabs selected="posts" items={[{ id: 'posts', label: 'Paylaşımlar' }, { id: 'media', label: 'Medya' }]} /><section className="feed-list profile-feed" aria-label="Profil paylaşımları">{demoPosts.map((post) => <PostCard key={post.timestamp} post={{ ...post, author: 'Ahmet Yılmaz', username }} />)}</section></AppShell>;
}
