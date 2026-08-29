'use client';

import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Avatar, Badge, Button, Card, OfficialBadge, Skeleton, VerifiedBadge } from '@/components/ui';
import { PostCard } from '@/components/domain/post-card';
import { ApiClientError } from '@/lib/api-client';
import { searchApi } from '@/search/search-api';
import { SEARCH_TYPES, type SearchPost, type SearchResponse, type SearchType } from '@/search/types';

const labels: Record<SearchType, string> = { USERS: 'Kişiler', POSTS: 'Paylaşımlar', QURAN: 'Kur’an', DHIKR: 'Zikir', HADITH: 'Hadis' };

export function SearchExperience({ initialQuery = '', initialType }: { initialQuery?: string; initialType?: SearchType }) {
  const auth = useAuth(); const router = useRouter(); const [input, setInput] = useState(initialQuery); const [query, setQuery] = useState(initialQuery); const [type, setType] = useState<SearchType | undefined>(initialType);
  const [result, setResult] = useState<SearchResponse | null>(null); const [loading, setLoading] = useState(false); const [error, setError] = useState<string | null>(null); const [validation, setValidation] = useState<string | null>(null); const [limit, setLimit] = useState(5); const requestRef = useRef(0); const routeRef = useRef<string | null>(null);

  async function run(nextQuery: string, nextType = type, nextLimit = 5) {
    const value = nextQuery.trim().replace(/\s+/gu, ' ');
    if (!auth.firebaseUser || auth.status !== 'ready') return;
    if (value.length < 2 || value.length > 100) { setValidation('Arama 2–100 karakter arasında olmalıdır.'); setResult(null); return; }
    const request = ++requestRef.current; setValidation(null); setError(null); setLoading(true); setQuery(value); setLimit(nextLimit);
    try { const response = await searchApi.search(auth.firebaseUser, value, nextType ? [nextType] : undefined, nextLimit); if (request === requestRef.current) setResult(response); }
    catch (cause) { if (request === requestRef.current) setError(cause instanceof ApiClientError && cause.status === 429 ? 'Çok fazla arama yapıldı. Kısa bir süre sonra tekrar deneyebilirsin.' : 'Arama şu anda tamamlanamadı.'); }
    finally { if (request === requestRef.current) setLoading(false); }
  }

  useEffect(() => { if (auth.status !== 'ready') return; const route = `${initialQuery}\u0000${initialType ?? ''}`; if (routeRef.current === route) return; const firstRoute = routeRef.current === null; routeRef.current = route; queueMicrotask(() => { if (!firstRoute) { setInput(initialQuery); setType(initialType); } if (initialQuery) void run(initialQuery, initialType); }); }, [auth.status, initialQuery, initialType]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { requestRef.current += 1; }, []);
  function submit(event: FormEvent) { event.preventDefault(); const value = input.trim().replace(/\s+/gu, ' '); const params = new URLSearchParams(); if (value) params.set('q', value); if (type) params.set('type', type); routeRef.current = `${value}\u0000${type ?? ''}`; router.push(params.size ? `/search?${params.toString()}` : '/search'); void run(value); }
  function select(next?: SearchType) { setType(next); if (query) { const params = new URLSearchParams({ q: query }); if (next) params.set('type', next); routeRef.current = `${query}\u0000${next ?? ''}`; router.push(`/search?${params.toString()}`); void run(query, next); } }
  function clear() { requestRef.current += 1; routeRef.current = '\u0000'; setInput(''); setQuery(''); setResult(null); setError(null); setValidation(null); router.push('/search'); }

  if (auth.status === 'bootstrapping') return <Shell><Loading /></Shell>;
  if (auth.status !== 'ready' || !auth.firebaseUser) return <Shell><PageHeader title="Ara" /><Card className="state"><Search className="state__icon" /><h2>Arama için devam edin</h2><p>Arama API’si doğrulanmış kullanıcı gerektirir. Bu sayfayı açmak otomatik misafir hesabı oluşturmaz.</p><Link className="button button--primary" href="/login?returnTo=%2Fsearch">Misafir Olarak Devam Et veya Giriş Yap</Link></Card></Shell>;
  const empty = result && Object.values(result.sections).every((section) => section.items.length === 0);
  return <Shell><PageHeader title="Ara" description="Kişileri, paylaşımları ve doğrulanmış içerikleri ara." /><form className="search-form" role="search" onSubmit={submit}><label className="search-input"><Search size={20} aria-hidden="true" /><span className="sr-only">Arama ifadesi</span><input aria-label="Arama ifadesi" value={input} minLength={2} maxLength={100} onChange={(event) => setInput(event.target.value)} placeholder="Ara…" />{input && <button type="button" className="icon-button" aria-label="Aramayı temizle" onClick={clear}><X size={18} /></button>}</label><Button type="submit">Ara</Button></form>{validation && <p className="search-message" role="alert">{validation}</p>}<div className="search-filters" aria-label="Arama türü">{[undefined, ...SEARCH_TYPES].map((item) => <button key={item ?? 'ALL'} type="button" aria-pressed={type === item} onClick={() => select(item)}>{item ? labels[item] : 'Tümü'}</button>)}</div><section className="search-results" aria-live="polite">{loading ? <Loading /> : error ? <Card className="state state--error"><p role="alert">{error}</p><Button onClick={() => void run(query, type, limit)}>Tekrar Dene</Button></Card> : !query ? <Card className="state"><Search className="state__icon" /><h2>Aramaya başlayın</h2><p>Kişileri, paylaşımları ve içerikleri ara.</p></Card> : empty ? <Card className="state"><h2>Aramana uygun sonuç bulunamadı.</h2><p>Farklı bir ifade deneyebilirsin.</p></Card> : result ? <Results result={result} onMore={limit < 20 ? () => void run(query, type, 20) : undefined} /> : null}</section></Shell>;
}

function Shell({ children }: { children: React.ReactNode }) { return <AppShell activePath="/search" layout="wide">{children}</AppShell>; }
function Loading() { return <div className="search-loading" role="status" aria-label="Arama sonuçları yükleniyor"><Skeleton /><Skeleton /><Skeleton /></div>; }
function Results({ result, onMore }: { result: SearchResponse; onMore?: () => void }) { return <div className="search-sections">{result.sections.users?.items.length ? <Section title="Kişiler"><div className="search-users">{result.sections.users.items.map((user) => <Link className="search-user card" key={user.username} href={`/profile/${encodeURIComponent(user.username)}`}><Avatar name={user.displayName} src={user.avatarUrl} /><span><strong>{user.displayName}</strong><small>@{user.username}</small></span>{user.accountType === 'VERIFIED' && <VerifiedBadge />}{user.accountType === 'OFFICIAL' && <OfficialBadge />}</Link>)}</div></Section> : null}{result.sections.posts?.items.length ? <Section title="Paylaşımlar"><div className="feed-list">{result.sections.posts.items.map((post) => <PostCard key={post.id} post={postView(post)} />)}</div></Section> : null}{result.sections.quran?.items.length ? <Section title="Kur’an"><div className="search-content-list">{result.sections.quran.items.map((item) => <Link className="card search-content" key={`${item.kind}:${item.surahNumber}:${item.ayahNumber ?? 0}`} href={`/quran?surah=${item.surahNumber}${item.ayahNumber ? `&ayah=${item.ayahNumber}` : ''}`}><Badge>{item.kind === 'SURAH' ? 'Sure' : `Ayet ${item.ayahNumber}`}</Badge><strong>{item.nameTurkish ?? item.nameLatin ?? `Sure ${item.surahNumber}`}</strong>{item.arabicText && <p className="arabic-text" dir="rtl" lang="ar">{item.arabicText}</p>}{item.translation && <p>{item.translation}</p>}</Link>)}</div></Section> : null}{result.sections.dhikr?.items.length ? <Section title="Zikir"><div className="search-content-list">{result.sections.dhikr.items.filter((item) => item.kind === 'PREDEFINED').map((item) => <Link className="card search-content" key={item.id} href="/dhikr"><strong>{item.title}</strong>{item.arabicText && <p className="arabic-text" dir="rtl" lang="ar">{item.arabicText}</p>}{item.transliteration && <p>{item.transliteration}</p>}{item.meaning && <p>{item.meaning}</p>}</Link>)}</div></Section> : null}{result.sections.hadith?.items.length ? <Section title="Hadis"><div className="search-content-list">{result.sections.hadith.items.map((item) => <Link className="card search-content" key={`${item.collection.code}:${item.referenceKey}`} href="/hadith"><strong>{item.collection.name}</strong><span>{item.book?.title ? `${item.book.title} · ` : ''}{item.reference}</span></Link>)}</div></Section> : null}{onMore && Object.values(result.sections).some((section) => section.hasMore) && <Button variant="secondary" onClick={onMore}>Daha fazla göster</Button>}</div>; }
function Section({ title, children }: { title: string; children: React.ReactNode }) { return <section className="search-section"><h2>{title}</h2>{children}</section>; }
function postView(post: SearchPost) { return { ...post, media: post.media.map((media) => ({ id: media.id, type: media.mediaType, url: media.url, mimeType: media.mimeType, width: media.width, height: media.height, durationMs: media.durationMs })) }; }
