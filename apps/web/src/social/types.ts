export type AccountType = 'STANDARD' | 'VERIFIED' | 'OFFICIAL';
export type PostMediaType = 'IMAGE' | 'VIDEO';

export interface PostViewModel {
  id: string;
  content: string | null;
  author: { username: string; displayName: string; avatarUrl: string | null; accountType: AccountType };
  media: Array<{ id: string; type: PostMediaType; url: string; mimeType: string; width: number | null; height: number | null; durationMs: number | null }>;
  likeCount: number;
  isLiked: boolean;
  isBookmarked: boolean;
  createdAt: string;
}

export interface PostPage { items: PostViewModel[]; nextCursor: string | null }
