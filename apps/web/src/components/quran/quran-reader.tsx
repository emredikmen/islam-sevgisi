'use client';

import Link from 'next/link';
import { Bookmark, ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '@/auth/auth-provider';
import { ApiClientError } from '@/lib/api-client';
import { quranApi, YAZIR_TRANSLATION_CODE } from '@/quran/quran-api';
import type { QuranAudioTrack, QuranBookmark, QuranProgress, QuranSurahDetail, QuranSurahSummary } from '@/quran/types';
import { AppShell, PageHeader } from '@/components/shell/app-shell';
import { Button, Card, Skeleton } from '@/components/ui';

type ReaderError = { scope: 'list' | 'detail'; status?: number; message: string };
const bookmarkKey = (surahNumber: number, ayahNumber: number) => `${surahNumber}:${ayahNumber}`;

export function QuranReader() {
  const auth = useAuth();
  const user = auth.firebaseUser;
  const [surahs, setSurahs] = useState<QuranSurahSummary[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [targetAyah, setTargetAyah] = useState<number | null>(null);
  const [detail, setDetail] = useState<QuranSurahDetail | null>(null);
  const [listLoading, setListLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<ReaderError | null>(null);
  const [progress, setProgress] = useState<QuranProgress | null>(null);
  const [progressLoading, setProgressLoading] = useState(true);
  const [progressSaving, setProgressSaving] = useState(false);
  const [progressError, setProgressError] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<QuranBookmark[]>([]);
  const [bookmarksLoading, setBookmarksLoading] = useState(true);
  const [bookmarkError, setBookmarkError] = useState<string | null>(null);
  const [bookmarkPending, setBookmarkPending] = useState<Set<string>>(new Set());
  const [audioTracks, setAudioTracks] = useState<QuranAudioTrack[]>([]);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const listRequest = useRef(0);
  const detailRequest = useRef(0);
  const audioRequest = useRef(0);

  const loadList = useCallback(async () => {
    if (!user || auth.status !== 'ready') return;
    const request = ++listRequest.current;
    setListLoading(true); setError(null);
    try {
      const items = await quranApi.listSurahs(user);
      if (request !== listRequest.current) return;
      setSurahs(items);
      const requested = readRequestedLocation();
      const initial = requested.surah && items.some((item) => item.number === requested.surah) ? requested.surah : items[0]?.number ?? null;
      setSelected((current) => current && items.some((item) => item.number === current) ? current : initial);
      if (initial === requested.surah) setTargetAyah(requested.ayah);
    } catch (cause) {
      if (request !== listRequest.current) return;
      setError(toReaderError('list', cause, 'Sure listesi yüklenemedi.')); setSurahs([]); setSelected(null);
    } finally { if (request === listRequest.current) setListLoading(false); }
  }, [auth.status, user]);

  const loadDetail = useCallback(async (number: number) => {
    if (!user) return;
    const request = ++detailRequest.current;
    setDetailLoading(true); setDetail(null); setError(null);
    try { const value = await quranApi.getSurah(user, number, YAZIR_TRANSLATION_CODE); if (request === detailRequest.current) setDetail(value); }
    catch (cause) { if (request === detailRequest.current) setError(toReaderError('detail', cause, 'Sure yüklenemedi.')); }
    finally { if (request === detailRequest.current) setDetailLoading(false); }
  }, [user]);

  const loadPersonalization = useCallback(async () => {
    if (!user) return;
    setProgressLoading(true); setBookmarksLoading(true); setProgressError(null); setBookmarkError(null);
    void quranApi.getProgress(user).then((value) => setProgress(value.progress)).catch((cause) => setProgressError(secondaryError(cause, 'Okuma konumu alınamadı.'))).finally(() => setProgressLoading(false));
    try {
      const collected = new Map<string, QuranBookmark>(); let cursor: string | undefined; const seenCursors = new Set<string>();
      do {
        const page = await quranApi.getBookmarks(user, cursor);
        page.items.forEach((item) => collected.set(bookmarkKey(item.surahNumber, item.ayahNumber), item));
        cursor = page.nextCursor ?? undefined;
        if (cursor && seenCursors.has(cursor)) throw new Error('Bookmark cursor repeated');
        if (cursor) seenCursors.add(cursor);
      } while (cursor);
      setBookmarks([...collected.values()]);
    } catch (cause) { setBookmarkError(secondaryError(cause, 'Kayıtlı ayetler alınamadı.')); }
    finally { setBookmarksLoading(false); }
  }, [user]);

  const loadAudio = useCallback(async (surahNumber: number) => {
    if (!user) return;
    const request = ++audioRequest.current;
    setAudioLoading(true); setAudioError(null); setAudioTracks([]);
    try {
      const [, tracks] = await Promise.all([quranApi.getReciters(user), quranApi.getAudioTracks(user, surahNumber)]);
      if (request === audioRequest.current) setAudioTracks(tracks.items);
    } catch (cause) { if (request === audioRequest.current) setAudioError(secondaryError(cause, 'Sesli okuma bilgisi alınamadı.')); }
    finally { if (request === audioRequest.current) setAudioLoading(false); }
  }, [user]);

  useEffect(() => { if (auth.status === 'ready') queueMicrotask(() => { void loadList(); void loadPersonalization(); }); return () => { listRequest.current += 1; }; }, [auth.status, loadList, loadPersonalization]);
  useEffect(() => { if (selected !== null) queueMicrotask(() => { void loadDetail(selected); void loadAudio(selected); }); return () => { detailRequest.current += 1; audioRequest.current += 1; }; }, [selected, loadAudio, loadDetail]);
  useEffect(() => {
    if (!detail || targetAyah === null) return;
    if (!detail.ayahs.some((ayah) => ayah.number === targetAyah)) return;
    const element = document.getElementById(`ayah-${detail.number}-${targetAyah}`);
    element?.focus({ preventScroll: true }); element?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  }, [detail, targetAyah]);

  const selectedIndex = useMemo(() => surahs.findIndex((item) => item.number === selected), [selected, surahs]);
  const bookmarked = useMemo(() => new Set(bookmarks.map((item) => bookmarkKey(item.surahNumber, item.ayahNumber))), [bookmarks]);
  const choose = useCallback((number: number, ayah?: number) => {
    if (!surahs.some((item) => item.number === number)) return;
    setSelected(number); setTargetAyah(ayah ?? null); setDetail(null); setError(null); writeLocation(number, ayah);
  }, [surahs]);

  const saveProgress = async (ayahNumber: number) => {
    if (!user || selected === null || progressSaving) return;
    setProgressSaving(true); setProgressError(null);
    try { setProgress(await quranApi.updateProgress(user, selected, ayahNumber)); }
    catch (cause) { setProgressError(secondaryError(cause, 'Okuma konumu kaydedilemedi. Lütfen tekrar deneyin.')); }
    finally { setProgressSaving(false); }
  };

  const toggleBookmark = async (ayahNumber: number) => {
    if (!user || !detail) return;
    const key = bookmarkKey(detail.number, ayahNumber); if (bookmarkPending.has(key)) return;
    const existing = bookmarked.has(key); const ayah = detail.ayahs.find((item) => item.number === ayahNumber); if (!ayah) return;
    const original = bookmarks.find((item) => bookmarkKey(item.surahNumber, item.ayahNumber) === key);
    setBookmarkPending((current) => new Set(current).add(key)); setBookmarkError(null);
    setBookmarks((current) => existing ? current.filter((item) => bookmarkKey(item.surahNumber, item.ayahNumber) !== key) : [{ surahNumber: detail.number, surahNameLatin: detail.nameLatin, ayahNumber, arabicText: ayah.arabicText, transliteration: null, translation: null, createdAt: new Date().toISOString() }, ...current]);
    try { await (existing ? quranApi.unbookmarkAyah(user, detail.number, ayahNumber) : quranApi.bookmarkAyah(user, detail.number, ayahNumber)); }
    catch (cause) { setBookmarks((current) => existing && original ? [original, ...current.filter((item) => bookmarkKey(item.surahNumber, item.ayahNumber) !== key)] : current.filter((item) => bookmarkKey(item.surahNumber, item.ayahNumber) !== key)); setBookmarkError(secondaryError(cause, 'Ayet kaydı güncellenemedi. Lütfen tekrar deneyin.')); }
    finally { setBookmarkPending((current) => { const next = new Set(current); next.delete(key); return next; }); }
  };

  if (auth.status === 'bootstrapping') return <QuranShell><QuranSkeleton /></QuranShell>;
  if (auth.status === 'unauthenticated') return <QuranShell><Card className="state"><h2>Kur’an okumaya devam edin</h2><p>Quran API doğrulanmış kimlik gerektiriyor. Otomatik misafir hesabı oluşturulmadı.</p><Link className="button button--primary" href="/login?returnTo=%2Fquran">Devam Et</Link></Card></QuranShell>;
  return <QuranShell><div className="quran-page"><main className="quran-workspace"><PageHeader title="Kur’an-ı Kerim" description="Doğrulanmış kanonik Arapça metin." /><Personalization progress={progress} progressLoading={progressLoading} progressError={progressError} bookmarks={bookmarks} bookmarksLoading={bookmarksLoading} bookmarkError={bookmarkError} audioTracks={audioTracks} audioLoading={audioLoading} audioError={audioError} choose={choose} />{error?.scope === 'list' ? <ErrorState error={error} retry={() => void loadList()} /> : listLoading ? <QuranSkeleton /> : surahs.length === 0 ? <Card className="state"><h2>Quran verisi kullanılamıyor.</h2><p>Gösterilebilecek sure bulunamadı.</p></Card> : <><div className="quran-mobile-select"><label htmlFor="surah-select">Sure seç</label><select id="surah-select" value={selected ?? ''} onChange={(event) => choose(Number(event.target.value))}>{surahs.map((surah) => <option key={surah.number} value={surah.number}>{surah.number}. {surah.nameLatin}</option>)}</select></div>{error?.scope === 'detail' ? <ErrorState error={error} retry={() => selected !== null && void loadDetail(selected)} /> : detailLoading || !detail ? <QuranSkeleton /> : <ReadingSurface detail={detail} previous={selectedIndex > 0 ? surahs[selectedIndex - 1] : undefined} next={selectedIndex >= 0 && selectedIndex < surahs.length - 1 ? surahs[selectedIndex + 1] : undefined} bookmarked={bookmarked} pending={bookmarkPending} progressSaving={progressSaving} targetAyah={targetAyah} choose={choose} saveProgress={(ayah) => void saveProgress(ayah)} toggleBookmark={(ayah) => void toggleBookmark(ayah)} />}</>}</main>{surahs.length > 0 && <SurahNavigation surahs={surahs} selected={selected} choose={choose} />}</div></QuranShell>;
}

function QuranShell({ children }: { children: React.ReactNode }) { return <AppShell activePath="/quran" layout="wide">{children}</AppShell>; }
function QuranSkeleton() { return <div className="quran-reader-skeleton" role="status" aria-label="Quran yükleniyor"><Skeleton /><Skeleton className="skeleton--line" /><Skeleton className="skeleton--line" /><Skeleton className="skeleton--line skeleton--short" /></div>; }
function ErrorState({ error, retry }: { error: { status?: number; message: string }; retry: () => void }) { return <Card className="state state--error"><h2>{error.status === 404 ? 'Sure bulunamadı.' : 'Quran verisi yüklenemedi.'}</h2><p>{error.status === 404 ? 'İstenen sure mevcut değil veya görüntülenemiyor.' : error.message}</p><Button onClick={retry}>Tekrar Dene</Button></Card>; }
function SurahNavigation({ surahs, selected, choose }: { surahs: QuranSurahSummary[]; selected: number | null; choose: (number: number) => void }) { return <aside className="quran-nav" aria-label="Sure navigasyonu"><Card><h2>Sureler</h2><ol>{surahs.map((surah) => <li key={surah.number}><button type="button" aria-current={selected === surah.number ? 'true' : undefined} onClick={() => choose(surah.number)}><span>{surah.number}</span><span><strong>{surah.nameLatin}</strong><small lang="ar" dir="rtl">{surah.nameArabic}</small></span><small>{surah.ayahCount} ayet</small></button></li>)}</ol></Card></aside>; }

function Personalization({ progress, progressLoading, progressError, bookmarks, bookmarksLoading, bookmarkError, audioTracks, audioLoading, audioError, choose }: { progress: QuranProgress | null; progressLoading: boolean; progressError: string | null; bookmarks: QuranBookmark[]; bookmarksLoading: boolean; bookmarkError: string | null; audioTracks: QuranAudioTrack[]; audioLoading: boolean; audioError: string | null; choose: (surah: number, ayah?: number) => void }) {
  return <section className="quran-personalization" aria-label="Kişisel Quran araçları"><Card className="quran-tool"><h2>Kaldığın yer</h2>{progressLoading ? <small role="status">Yükleniyor…</small> : progress ? <button type="button" onClick={() => choose(progress.surahNumber, progress.ayahNumber)}>{progress.surahNumber}. sure · {progress.ayahNumber}. ayet</button> : <small>Henüz kaydedilmiş bir konum yok.</small>}{progressError && <small className="quran-tool-error" role="status">{progressError}</small>}</Card><Card className="quran-tool"><h2>Kayıtlı ayetler</h2>{bookmarksLoading ? <small role="status">Yükleniyor…</small> : bookmarks.length === 0 ? <small>Henüz kayıtlı ayet yok.</small> : <div className="quran-bookmark-list">{bookmarks.map((item) => <button type="button" key={bookmarkKey(item.surahNumber, item.ayahNumber)} onClick={() => choose(item.surahNumber, item.ayahNumber)}><span>{item.surahNameLatin} · {item.ayahNumber}</span><span className="arabic-text" lang="ar" dir="rtl">{item.arabicText}</span></button>)}</div>}{bookmarkError && <small className="quran-tool-error" role="status">{bookmarkError}</small>}</Card><AudioAvailability tracks={audioTracks} loading={audioLoading} error={audioError} /></section>;
}

function AudioAvailability(props: { tracks: QuranAudioTrack[]; loading: boolean; error: string | null }) {
  void props;
  return null;
}

export function DeferredAudioAvailability({ tracks, loading, error }: { tracks: QuranAudioTrack[]; loading: boolean; error: string | null }) {
  const [selected, setSelected] = useState(0); const track = tracks[selected] ?? tracks[0]; const selectedIndex = track ? tracks.indexOf(track) : 0;
  return <Card className="quran-tool"><h2><Volume2 size={16} /> Sesli okuma</h2>{loading ? <small role="status">Uygun kayıtlar denetleniyor…</small> : error ? <small className="quran-tool-error" role="status">{error}</small> : !track ? <small>Sesli okuma henüz kullanıma hazır değil.</small> : <><label htmlFor="quran-audio-track">Okuyucu</label><select id="quran-audio-track" value={selectedIndex} onChange={(event) => setSelected(Number(event.target.value))}>{tracks.map((item, index) => <option value={index} key={`${item.reciter.code}:${item.source.code}`}>{item.reciter.displayName}</option>)}</select><audio controls preload="none" src={track.playbackUrl}>Tarayıcınız ses oynatmayı desteklemiyor.</audio></>}</Card>;
}

function ReadingSurface({ detail, previous, next, bookmarked, pending, progressSaving, targetAyah, choose, saveProgress, toggleBookmark }: { detail: QuranSurahDetail; previous?: QuranSurahSummary; next?: QuranSurahSummary; bookmarked: Set<string>; pending: Set<string>; progressSaving: boolean; targetAyah: number | null; choose: (number: number) => void; saveProgress: (ayah: number) => void; toggleBookmark: (ayah: number) => void }) {
  return <Card className="quran-surface"><header><span className="quran-surah-number">{detail.number}. sure</span><h2>{detail.nameLatin}</h2><p className="arabic-text arabic-text--title" dir="rtl" lang="ar">{detail.nameArabic}</p><p>{detail.ayahCount} ayet</p>{detail.translationSource ? <p className="quran-translation-heading">Meal: {detail.translationSource.name}</p> : <p className="quran-translation-unavailable" role="status">Meal şu anda yüklenemedi.</p>}</header>{detail.ayahs.length === 0 ? <div className="state"><h3>Ayetler kullanılamıyor.</h3></div> : <div className="quran-ayahs">{detail.ayahs.map((ayah) => { const key = bookmarkKey(detail.number, ayah.number); const saved = bookmarked.has(key); return <article className={`quran-ayah${targetAyah === ayah.number ? ' quran-ayah--target' : ''}`} id={`ayah-${detail.number}-${ayah.number}`} tabIndex={targetAyah === ayah.number ? -1 : undefined} key={ayah.number}><span className="ayah-number">{ayah.number}</span><p className="arabic-text" dir="rtl" lang="ar">{ayah.arabicText}</p>{ayah.translation && <section className="quran-translation" aria-label={`${ayah.number}. ayet meali`}><h3>{detail.translationSource?.name ?? 'Türkçe meal'}</h3><p lang="tr" dir="ltr">{ayah.translation}</p></section>}<div className="quran-ayah-actions"><Button variant="ghost" disabled={progressSaving} onClick={() => saveProgress(ayah.number)}>Burada kaldım</Button><Button variant="ghost" aria-label={`${detail.nameLatin} ${ayah.number}. ayeti ${saved ? 'kayıttan kaldır' : 'kaydet'}`} aria-pressed={saved} disabled={pending.has(key)} onClick={() => toggleBookmark(ayah.number)}><Bookmark size={16} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Kaydı kaldır' : 'Kaydet'}</Button></div></article>; })}</div>}<footer className="quran-reader-actions"><Button variant="secondary" disabled={!previous} aria-label="Önceki sure" onClick={() => previous && choose(previous.number)}><ChevronLeft size={18} /> Önceki</Button><Button variant="secondary" disabled={!next} aria-label="Sonraki sure" onClick={() => next && choose(next.number)}>Sonraki <ChevronRight size={18} /></Button></footer>{detail.translationSource && <p className="quran-source">{detail.translationSource.attributionText ?? 'Kaynak: Tanzil Project'}</p>}{detail.arabicSource && <SourceAttribution source={detail.arabicSource} />}</Card>;
}
function SourceAttribution({ source }: { source: NonNullable<QuranSurahDetail['arabicSource']> }) { const label = [source.name, source.version].filter(Boolean).join(' — '); return <p className="quran-source">Metin kaynağı: {source.sourceUrl ? <a href={source.sourceUrl} target="_blank" rel="noreferrer">{label}</a> : label}{source.attributionText ? ` · ${source.attributionText}` : ''}</p>; }
function toReaderError(scope: ReaderError['scope'], cause: unknown, fallback: string): ReaderError { return { scope, status: cause instanceof ApiClientError ? cause.status : undefined, message: cause instanceof Error ? cause.message : fallback }; }
function secondaryError(cause: unknown, fallback: string): string { return cause instanceof ApiClientError ? cause.message : fallback; }
function readRequestedLocation(): { surah: number | null; ayah: number | null } { if (typeof window === 'undefined') return { surah: null, ayah: null }; const query = new URLSearchParams(window.location.search); return { surah: positiveInteger(query.get('surah')), ayah: positiveInteger(query.get('ayah')) }; }
function positiveInteger(value: string | null): number | null { if (!value || !/^\d+$/u.test(value)) return null; const number = Number(value); return Number.isSafeInteger(number) && number > 0 ? number : null; }
function writeLocation(surah: number, ayah?: number) { if (typeof window === 'undefined') return; const query = new URLSearchParams(); query.set('surah', String(surah)); if (ayah) query.set('ayah', String(ayah)); window.history.replaceState(null, '', `/quran?${query.toString()}`); }
