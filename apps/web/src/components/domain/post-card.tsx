'use client';

import Link from 'next/link';
import { Bookmark, Heart, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { useRegisteredAction } from '@/auth/auth-gate';
import { ApiClientError } from '@/lib/api-client';
import { socialApi } from '@/social/social-api';
import type { PostViewModel } from '@/social/types';
import { Avatar, OfficialBadge, VerifiedBadge } from '@/components/ui';
import { ReportDialog } from '@/components/social/report-dialog';

const dateFormatter = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Istanbul' });

export function PostCard({ post: initialPost, onChange, onUnavailable }: { post: PostViewModel; onChange?: (post: PostViewModel) => void; onUnavailable?: () => void }) {
  const auth = useAuth(); const gate = useRegisteredAction('/');
  const [optimisticPost, setOptimisticPost] = useState<PostViewModel | null>(null); const [pending, setPending] = useState<'like' | 'bookmark' | null>(null); const [error, setError] = useState<string | null>(null); const [reportOpen, setReportOpen] = useState(false); const post = optimisticPost ?? initialPost;
  const isOwnPost = auth.applicationUser?.profile?.username === post.author.username;

  async function mutate(kind: 'like' | 'bookmark') {
    if (pending) return;
    await gate(async () => {
      const user = auth.firebaseUser; if (!user) return;
      const before = post; const next = kind === 'like' ? { ...post, isLiked: !post.isLiked, likeCount: Math.max(0, post.likeCount + (post.isLiked ? -1 : 1)) } : { ...post, isBookmarked: !post.isBookmarked };
      setPending(kind); setError(null); setOptimisticPost(next); onChange?.(next);
      try { if (kind === 'like') await (before.isLiked ? socialApi.unlike(user, post.id) : socialApi.like(user, post.id)); else await (before.isBookmarked ? socialApi.unbookmark(user, post.id) : socialApi.bookmark(user, post.id)); }
      catch (cause) { onChange?.(before); if (cause instanceof ApiClientError && (cause.status === 404 || cause.status === 410)) onUnavailable?.(); else setError(cause instanceof Error ? cause.message : 'İşlem tamamlanamadı.'); }
      finally { setOptimisticPost(null); setPending(null); }
    });
  }

  return <><article className="post-card"><header className="post-card__header"><Avatar name={post.author.displayName} src={post.author.avatarUrl} /><div><div className="identity"><Link href={`/profile/${encodeURIComponent(post.author.username)}`}><strong>{post.author.displayName}</strong></Link>{post.author.accountType === 'VERIFIED' && <VerifiedBadge />}{post.author.accountType === 'OFFICIAL' && <OfficialBadge />}</div><span>@{post.author.username} · <time dateTime={post.createdAt}>{formatDate(post.createdAt)}</time></span></div>{!isOwnPost && auth.firebaseUser && <button className="post-card__menu" type="button" aria-label="Gönderi seçenekleri" onClick={() => setReportOpen(true)}><MoreHorizontal size={20} /></button>}</header>{post.content && <p className="post-card__text">{post.content}</p>}{post.media.length > 0 && <div className={`post-media-grid post-media-grid--${Math.min(post.media.length, 4)}`}>{post.media.map((media) => media.type === 'IMAGE' ? <img // eslint-disable-line @next/next/no-img-element
    key={media.id} src={media.url} alt="Paylaşım görseli" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} /> : <video key={media.id} src={media.url} controls preload="metadata" aria-label="Paylaşım videosu" />)}</div>}<footer className="post-actions"><button type="button" aria-label={post.isLiked ? 'Beğeniyi kaldır' : 'Beğen'} aria-pressed={post.isLiked} disabled={pending !== null} onClick={() => void mutate('like')}><Heart size={21} fill={post.isLiked ? 'currentColor' : 'none'} /><span>{post.likeCount}</span></button><button type="button" aria-label={post.isBookmarked ? 'Kaydı kaldır' : 'Kaydet'} aria-pressed={post.isBookmarked} disabled={pending !== null} onClick={() => void mutate('bookmark')}><Bookmark size={20} fill={post.isBookmarked ? 'currentColor' : 'none'} /></button></footer>{error && <p className="post-action-error" role="alert">{error}</p>}</article>{reportOpen && auth.firebaseUser && <ReportDialog targetLabel="gönderi" onClose={() => setReportOpen(false)} onSubmit={(input) => socialApi.reportPost(auth.firebaseUser!, post.id, input)} />}</>;
}

function formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Tarih bilinmiyor' : dateFormatter.format(date); }
