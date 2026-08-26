import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { PrayerTimesCard } from '@/components/domain/feed-panels';
import { SocialFeed } from '@/components/social/social-feed';

export default function FeedPage() {
  return <AppShell activePath="/" rightPanel={<PrayerTimesCard />}><PageHeader title="Ana Sayfa" description="Takip ettiğin hesapların ve kendi paylaşımlarının kronolojik akışı." /><SocialFeed mode="timeline" /></AppShell>;
}
