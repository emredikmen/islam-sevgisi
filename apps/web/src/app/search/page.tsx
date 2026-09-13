import { SearchExperience } from '@/components/search/search-experience';
import { SEARCH_TYPES, type SearchType } from '@/search/types';

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const params = await searchParams;
  const type = SEARCH_TYPES.includes(params.type as SearchType) ? params.type as SearchType : undefined;
  return <SearchExperience initialQuery={params.q ?? ''} initialType={type} />;
}
