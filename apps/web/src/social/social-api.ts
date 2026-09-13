import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { ReportInput } from '@/profile/types';
import type { AccountType, CommentPage, CommentViewModel, PostMediaType, PostPage, PostViewModel } from './types';

interface PostDto {
  id: string; content: string | null; createdAt: string; likeCount: number; commentCount: number; isLiked: boolean; isBookmarked: boolean;
  author: { username: string; displayName: string; avatarUrl: string | null; accountType: AccountType };
  media: Array<{ id: string; mediaType: PostMediaType; url: string; mimeType: string; width: number | null; height: number | null; durationMs: number | null; sortOrder: number }>;
}
interface PostListDto { items: PostDto[]; nextCursor: string | null }
interface UploadIntent { uploadId: string; uploadUrl: string; method: 'PUT'; headers: Record<string, string>; expiresAt: string }

export function mapPost(post: PostDto): PostViewModel {
  return { id: post.id, content: post.content, author: post.author,
    media: [...post.media].sort((a, b) => a.sortOrder - b.sortOrder).map((media) => ({ id: media.id, type: media.mediaType, url: media.url, mimeType: media.mimeType, width: media.width, height: media.height, durationMs: media.durationMs })),
    likeCount: Math.max(0, post.likeCount), commentCount: Math.max(0, post.commentCount ?? 0), isLiked: post.isLiked, isBookmarked: post.isBookmarked, createdAt: post.createdAt };
}
function pagePath(path: string, cursor?: string): string {
  const query = new URLSearchParams({ limit: '20' }); if (cursor) query.set('cursor', cursor); return `${path}?${query}`;
}
async function list(user: User, path: string, cursor?: string): Promise<PostPage> {
  const response = await apiFetch<PostListDto>(user, pagePath(path, cursor));
  return { items: response.items.map(mapPost), nextCursor: response.nextCursor };
}

export const socialApi = {
  timeline: (user: User, cursor?: string) => list(user, '/v1/feed', cursor),
  explore: (user: User, cursor?: string) => list(user, '/v1/explore/posts', cursor),
  bookmarks: (user: User, cursor?: string) => list(user, '/v1/me/bookmarks', cursor),
  userPosts: (user: User, username: string, cursor?: string) => list(user, `/v1/users/${encodeURIComponent(username)}/posts`, cursor),
  async createPost(user: User, content: string, mediaUploadIds: string[] = []): Promise<PostViewModel> {
    return mapPost(await apiFetch<PostDto>(user, '/v1/posts', { method: 'POST', body: JSON.stringify({ content: content.trim() || undefined, mediaUploadIds: mediaUploadIds.length ? mediaUploadIds : undefined }) }));
  },
  like: (user: User, postId: string) => apiFetch<void>(user, `/v1/posts/${postId}/like`, { method: 'POST' }),
  unlike: (user: User, postId: string) => apiFetch<void>(user, `/v1/posts/${postId}/like`, { method: 'DELETE' }),
  bookmark: (user: User, postId: string) => apiFetch<void>(user, `/v1/posts/${postId}/bookmark`, { method: 'POST' }),
  unbookmark: (user: User, postId: string) => apiFetch<void>(user, `/v1/posts/${postId}/bookmark`, { method: 'DELETE' }),
  reportPost: (user: User, postId: string, input: ReportInput) => apiFetch<void>(user, `/v1/posts/${postId}/report`, { method: 'POST', body: JSON.stringify(input) }),
  comments: (user:User,postId:string,cursor?:string):Promise<CommentPage> => apiFetch(user, pagePath(`/v1/posts/${postId}/comments`,cursor)),
  createComment: (user:User,postId:string,body:string):Promise<CommentViewModel> => apiFetch(user,`/v1/posts/${postId}/comments`,{method:'POST',body:JSON.stringify({body})}),
  likeComment: (user:User,id:string) => apiFetch<void>(user,`/v1/comments/${id}/like`,{method:'POST'}),
  unlikeComment: (user:User,id:string) => apiFetch<void>(user,`/v1/comments/${id}/like`,{method:'DELETE'}),
  deleteComment: (user:User,id:string) => apiFetch<void>(user,`/v1/comments/${id}`,{method:'DELETE'}),
  reportComment: (user:User,id:string,input:ReportInput) => apiFetch<void>(user,`/v1/comments/${id}/report`,{method:'POST',body:JSON.stringify(input)}),
  async uploadImage(user: User, file: File): Promise<string> {
    const intent = await apiFetch<UploadIntent>(user, '/v1/media/uploads', { method: 'POST', body: JSON.stringify({ mediaType: 'IMAGE', mimeType: file.type, sizeBytes: file.size }) });
    try {
      const uploaded = await fetch(intent.uploadUrl, { method: intent.method, headers: intent.headers, body: file });
      if (!uploaded.ok) throw new Error('Medya yüklenemedi. Lütfen tekrar deneyin.');
      await apiFetch(user, `/v1/media/uploads/${intent.uploadId}/complete`, { method: 'POST' });
      return intent.uploadId;
    } catch (error) {
      try { await apiFetch(user, `/v1/media/uploads/${intent.uploadId}`, { method: 'DELETE' }); } catch { /* best-effort abort */ }
      throw error;
    }
  },
};
