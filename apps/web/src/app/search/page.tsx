import { SearchExperience } from '@/components/search/search-experience';
import type { SearchType } from '@/search/types';

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const params = await searchParams;
  const type = ['USERS', 'POSTS', 'QURAN', 'DHIKR', 'HADITH'].includes(params.type ?? '') ? params.type as SearchType : undefined;
  return <SearchExperience initialQuery={params.q ?? ''} initialType={type} />;
}
