import { AppShell } from '@/components/shell/app-shell';
import { Avatar, Card } from '@/components/ui';

export default async function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  return <AppShell activePath={`/profile/${username}`} layout="wide"><header className="profile-header"><Avatar name={username} size="lg" /><div className="profile-copy"><div className="profile-title"><h1>@{username}</h1></div><p>Gerçek profil ayrıntıları ve kullanıcı paylaşımları W4 kapsamında bağlanacak.</p></div></header><Card className="state"><h2>Profil entegrasyonu yakında</h2><p>Bu sayfa henüz backend profil verisi göstermiyor.</p></Card></AppShell>;
}
