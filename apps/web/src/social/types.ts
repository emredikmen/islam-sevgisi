export type AccountType = 'STANDARD' | 'VERIFIED' | 'OFFICIAL';
export type PostMediaType = 'IMAGE' | 'VIDEO';

export interface PostViewModel {
  id: string;
  content: string | null;
  author: { username: string; displayName: string; avatarUrl: string | null; accountType: AccountType };
  media: Array<{ id: string; type: PostMediaType; url: string; mimeType: string; width: number | null; height: number | null; durationMs: number | null }>;
  likeCount: number;
  commentCount?: number;
  isLiked: boolean;
  isBookmarked: boolean;
  createdAt: string;
}

export interface PostPage { items: PostViewModel[]; nextCursor: string | null }
export interface CommentViewModel { id:string;body:string;author:PostViewModel['author'];likeCount:number;viewerHasLiked:boolean;viewerCanDelete:boolean;createdAt:string }
export interface CommentPage { items:CommentViewModel[];nextCursor:string|null }
