import { AppShell, PageHeader } from '@/components/shell/app-shell'; import { SocialFeed } from '@/components/social/social-feed';
export default function Page(){return <AppShell activePath="/explore"><PageHeader title="Keşfet" description="Takip grafiğinden bağımsız kronolojik paylaşımlar." /><SocialFeed mode="explore" /></AppShell>;}
