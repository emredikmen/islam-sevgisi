import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { BlockedUserListPage, FollowListPage, ProfileViewModel, ReportInput } from './types';

const userPath = (username: string) => `/v1/users/${encodeURIComponent(username)}`;
const listPath = (username: string, direction: 'followers' | 'following', cursor?: string) => { const query = new URLSearchParams({ limit: '20' }); if (cursor) query.set('cursor', cursor); return `${userPath(username)}/${direction}?${query}`; };
const blockedListPath = (cursor?: string) => { const query = new URLSearchParams({ limit: '20' }); if (cursor) query.set('cursor', cursor); return `/v1/me/blocked-users?${query}`; };

export const profileApi = {
  get: (user: User, username: string) => apiFetch<ProfileViewModel>(user, userPath(username)),
  followers: (user: User, username: string, cursor?: string) => apiFetch<FollowListPage>(user, listPath(username, 'followers', cursor)),
  following: (user: User, username: string, cursor?: string) => apiFetch<FollowListPage>(user, listPath(username, 'following', cursor)),
  blockedUsers: (user: User, cursor?: string) => apiFetch<BlockedUserListPage>(user, blockedListPath(cursor)),
  follow: (user: User, username: string) => apiFetch<void>(user, `${userPath(username)}/follow`, { method: 'POST' }),
  unfollow: (user: User, username: string) => apiFetch<void>(user, `${userPath(username)}/follow`, { method: 'DELETE' }),
  block: (user: User, username: string) => apiFetch<void>(user, `${userPath(username)}/block`, { method: 'POST' }),
  unblock: (user: User, username: string) => apiFetch<void>(user, `${userPath(username)}/block`, { method: 'DELETE' }),
  reportUser: (user: User, username: string, input: ReportInput) => apiFetch<void>(user, `${userPath(username)}/report`, { method: 'POST', body: JSON.stringify(input) }),
};
