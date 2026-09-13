import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import { SEARCH_TYPES, type SearchResponse, type SearchType } from './types';

export const searchApi = {
  search(user: User, query: string, types?: SearchType[], limitPerType = 5) {
    const params = new URLSearchParams({ q: query, limitPerType: String(limitPerType) });
    params.set('types', (types?.length ? types : SEARCH_TYPES).join(','));
    return apiFetch<SearchResponse>(user, `/v1/search?${params.toString()}`);
  },
};
