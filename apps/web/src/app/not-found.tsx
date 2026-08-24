import Link from 'next/link';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { EmptyState } from '@/components/ui';

export default function NotFound() {
  return <AppShell activePath=""><PageHeader title="Sayfa bulunamadı" /><EmptyState title="Aradığın sayfa burada değil" description="Bağlantıyı kontrol edebilir veya ana sayfaya dönebilirsin." action={<Link className="button button--primary" href="/">Ana Sayfaya Dön</Link>} /></AppShell>;
}
