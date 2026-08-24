import type { LucideIcon } from 'lucide-react';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { EmptyState } from '@/components/ui';

export function PlaceholderPage({ activePath, title, description, icon: Icon }: { activePath: string; title: string; description: string; icon: LucideIcon }) {
  return <AppShell activePath={activePath}><PageHeader title={title} /><EmptyState title="Bu alan hazırlanıyor" description={description} action={<Icon size={24} aria-hidden="true" />} /></AppShell>;
}
