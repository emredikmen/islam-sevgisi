import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { SearchResponse, SearchType } from './types';

export const searchApi = {
  search(user: User, query: string, types?: SearchType[], limitPerType = 5) {
    const params = new URLSearchParams({ q: query, limitPerType: String(limitPerType) });
    if (types?.length) params.set('types', types.join(','));
    return apiFetch<SearchResponse>(user, `/v1/search?${params.toString()}`);
  },
};
