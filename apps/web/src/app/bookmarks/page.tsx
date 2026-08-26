import { AppShell, PageHeader } from '@/components/shell/app-shell'; import { SocialFeed } from '@/components/social/social-feed';
export default function Page(){return <AppShell activePath="/bookmarks"><PageHeader title="Kaydedilenler" description="Yalnızca sana görünen kayıtlı paylaşımların." /><SocialFeed mode="bookmarks" /></AppShell>;}
