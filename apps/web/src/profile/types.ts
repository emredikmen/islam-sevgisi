import type { AccountType } from '@/social/types';
export interface ProfileViewModel { username: string; displayName: string; bio: string | null; avatarUrl: string | null; coverUrl: string | null; accountType: AccountType; isPrivate: boolean; followerCount: number; followingCount: number; isSelf: boolean; isFollowing: boolean }
export interface FollowListItemViewModel { username: string; displayName: string; avatarUrl: string | null; accountType: AccountType; isFollowing: boolean }
export interface FollowListPage { items: FollowListItemViewModel[]; nextCursor: string | null }
export interface BlockedUserViewModel { userId: string; username: string; displayName: string; avatarUrl: string | null }
export interface BlockedUserListPage { items: BlockedUserViewModel[]; nextCursor: string | null }
export type ReportReason = 'SPAM' | 'HARASSMENT' | 'HATE' | 'FALSE_RELIGIOUS_INFORMATION' | 'SEXUAL_CONTENT' | 'VIOLENCE' | 'OTHER';
export interface ReportInput { reason: ReportReason; description?: string | null }
