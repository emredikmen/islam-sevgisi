import { Bookmark, Heart, MessageCircle, MoreHorizontal, Share2 } from 'lucide-react';
import { Avatar, IconButton, OfficialBadge, VerifiedBadge } from '@/components/ui';

export interface PostViewModel {
  author: string;
  username: string;
  timestamp: string;
  text: string;
  likeCount: number;
  commentCount: number;
  verified?: boolean;
  official?: boolean;
  mediaLabel?: string;
}

export function PostCard({ post }: { post: PostViewModel }) {
  return <article className="post-card"><header className="post-card__header"><Avatar name={post.author} /><div><div className="identity"><strong>{post.author}</strong>{post.verified && <VerifiedBadge />}{post.official && <OfficialBadge />}</div><span>@{post.username} · {post.timestamp}</span></div><IconButton label="Paylaşım menüsü"><MoreHorizontal size={20} /></IconButton></header><p className="post-card__text">{post.text}</p>{post.mediaLabel && <div className="post-media" role="img" aria-label={post.mediaLabel}><span>{post.mediaLabel}</span></div>}<footer className="post-actions"><button aria-label="Beğen" title="Beğen"><Heart size={21} /><span>{post.likeCount}</span></button><button aria-label="Yorumları görüntüle" title="Yorumları görüntüle"><MessageCircle size={21} /><span>{post.commentCount}</span></button><button aria-label="Paylaş" title="Paylaş"><Share2 size={20} /></button><button aria-label="Kaydet" title="Kaydet"><Bookmark size={20} /></button></footer></article>;
}

export const demoPosts: PostViewModel[] = [
  { author: 'Deniz Kaya', username: 'denizkaya', timestamp: '2 sa', text: 'Bugün kısa bir yürüyüş ve sessiz bir okuma molası için zaman ayırdım. Küçük duraklar güne başka bir ritim katıyor.', likeCount: 24, commentCount: 5, verified: true },
  { author: 'Mert Aydın', username: 'mertaydin', timestamp: 'Dün', text: 'Mahalle kütüphanesinde sakin bir köşe keşfettim. Yeni haftanın okuma listesi hazır.', likeCount: 112, commentCount: 18, mediaLabel: 'Sıcak tonlarda soyut mimari yer tutucu' },
];
