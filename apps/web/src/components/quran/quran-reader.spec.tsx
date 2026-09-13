import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ApiClientError } from '@/lib/api-client';
import { QuranReader } from './quran-reader';

const mocks = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), progress: vi.fn(), saveProgress: vi.fn(), bookmarks: vi.fn(), addBookmark: vi.fn(), removeBookmark: vi.fn(), reciters: vi.fn(), tracks: vi.fn(), auth: { status: 'ready', firebaseUser: { uid: 'safe' } } }));
vi.mock('@/auth/auth-provider', () => ({ useAuth: () => mocks.auth }));
vi.mock('@/quran/quran-api', () => ({ YAZIR_TRANSLATION_CODE: 'tr.yazir', quranApi: { listSurahs: mocks.list, getSurah: mocks.detail, getProgress: mocks.progress, updateProgress: mocks.saveProgress, getBookmarks: mocks.bookmarks, bookmarkAyah: mocks.addBookmark, unbookmarkAyah: mocks.removeBookmark, getReciters: mocks.reciters, getAudioTracks: mocks.tracks } }));
vi.mock('@/components/shell/app-shell', () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>, PageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));
const surahs = [
  { number: 1, nameArabic: 'الفاتحة', nameLatin: 'Al-Fatiha', nameTurkish: null, ayahCount: 1, revelationType: 'MECCAN', revelationOrder: 5 },
  { number: 2, nameArabic: 'البقرة', nameLatin: 'Al-Baqara', nameTurkish: null, ayahCount: 1, revelationType: 'MEDINAN', revelationOrder: 87 },
] as const;
const exactArabic = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
const detail = (number: 1 | 2) => ({ ...surahs[number - 1], arabicSource: { code: 'tanzil-uthmani-1.1', name: 'Tanzil Uthmani', publisher: 'Tanzil Project', sourceUrl: 'https://tanzil.net/', licenseName: 'CC BY 3.0', licenseUrl: null, version: '1.1', attributionText: 'Tanzil Project' }, translationSource: null, ayahs: [{ number: 1, globalNumber: number, arabicText: number === 1 ? exactArabic : 'الم', transliteration: null, translation: null }] });
const saved = { surahNumber: 2, surahNameLatin: 'Al-Baqara', ayahNumber: 1, arabicText: 'الم', transliteration: null, translation: null, createdAt: '2026-01-01T00:00:00.000Z' };

const translationSource = { code: 'tr.yazir', name: 'Elmalılı Hamdi Yazır', translator: 'Elmalılı Hamdi Yazır', languageCode: 'tr', source: 'Tanzil Project', version: 'official-export-2026-08-30', attributionText: 'Kaynak: Tanzil Project', isDefault: false };
const translatedDetail = (number: 1 | 2) => { const value = detail(number); return { ...value, translationSource, ayahs: value.ayahs.map((ayah) => ({ ...ayah, translation: number === 1 ? 'Uzun ve özgün Tanzil Elmalılı meal fixture metni.' : 'İkinci sure meal fixture metni.' })) }; };

describe('QuranReader', () => {
  beforeEach(() => {
    vi.clearAllMocks(); window.history.replaceState(null, '', '/quran'); Object.assign(mocks.auth, { status: 'ready', firebaseUser: { uid: 'safe' } });
    mocks.list.mockResolvedValue(surahs); mocks.detail.mockImplementation((_user, number) => Promise.resolve(translatedDetail(number))); mocks.progress.mockResolvedValue({ progress: null }); mocks.saveProgress.mockResolvedValue({ surahNumber: 1, ayahNumber: 1, updatedAt: '2026-01-01T00:00:00.000Z' }); mocks.bookmarks.mockResolvedValue({ items: [], nextCursor: null, translationSource: null }); mocks.addBookmark.mockResolvedValue(undefined); mocks.removeBookmark.mockResolvedValue(undefined); mocks.reciters.mockResolvedValue({ items: [] }); mocks.tracks.mockResolvedValue({ surahNumber: 1, items: [] });
  });
  it('loads real surahs, preserves exact Arabic and provenance without fake content or raw HTML', async () => {
    render(<QuranReader />); expect(await screen.findByText(exactArabic)).toHaveAttribute('dir', 'rtl'); expect(screen.getByText(/Metin kaynağı:/)).toHaveTextContent('Tanzil Uthmani — 1.1'); expect(document.body.textContent).not.toMatch(/meal olan Allah|Demo konum|fake reciter/i); expect(document.querySelector('[dangerouslySetInnerHTML]')).toBeNull();
  });
  it('renders the Elmalılı meal below Arabic with accessible semantics and one Tanzil attribution', async () => {
    render(<QuranReader />); expect(await screen.findByText('Uzun ve özgün Tanzil Elmalılı meal fixture metni.')).toHaveAttribute('lang', 'tr'); expect(screen.getByText('Elmalılı Hamdi Yazır')).toBeVisible(); expect(screen.getByText('Meal: Elmalılı Hamdi Yazır')).toBeVisible(); expect(screen.getByText('Kaynak: Tanzil Project')).toBeVisible();
  });
  it('keeps Arabic reading available when the requested translation is unavailable', async () => {
    mocks.detail.mockResolvedValue(detail(1)); render(<QuranReader />); expect(await screen.findByText(exactArabic)).toBeVisible(); expect(screen.getByText('Meal şu anda yüklenemedi.')).toBeVisible();
  });
  it('shows honest empty progress and bookmarks without unfinished audio controls', async () => {
    render(<QuranReader />); await screen.findByText(exactArabic); expect(screen.getByText('Henüz kaydedilmiş bir konum yok.')).toBeVisible(); expect(screen.getByText('Henüz kayıtlı ayet yok.')).toBeVisible(); expect(screen.queryByText(/Sesli okuma/)).not.toBeInTheDocument(); expect(document.querySelector('audio')).toBeNull();
  });
  it('shows independent progress and bookmark loading states without blocking reading', async () => {
    mocks.progress.mockReturnValue(new Promise(() => undefined)); mocks.bookmarks.mockReturnValue(new Promise(() => undefined)); render(<QuranReader />); expect(await screen.findByText(exactArabic)).toBeVisible(); expect(screen.getAllByText('Yükleniyor…')).toHaveLength(2);
  });
  it('renders saved progress and continues at the exact location', async () => {
    mocks.progress.mockResolvedValue({ progress: { surahNumber: 2, ayahNumber: 1, updatedAt: '2026-01-01T00:00:00.000Z' } }); render(<QuranReader />); fireEvent.click(await screen.findByRole('button', { name: '2. sure · 1. ayet' })); expect(await screen.findByText('الم')).toBeVisible(); expect(window.location.search).toBe('?surah=2&ayah=1');
  });
  it('ignores an invalid saved position without disrupting the selected surah', async () => {
    mocks.progress.mockResolvedValue({ progress: { surahNumber: 999, ayahNumber: 1, updatedAt: '2026-01-01T00:00:00.000Z' } }); render(<QuranReader />); fireEvent.click(await screen.findByRole('button', { name: '999. sure · 1. ayet' })); expect(await screen.findByText(exactArabic)).toBeVisible(); expect(mocks.detail).toHaveBeenCalledTimes(1); expect(window.location.search).toBe('');
  });
  it('saves progress only on the explicit semantic action and prevents mutation spam', async () => {
    let release!: () => void; mocks.saveProgress.mockReturnValue(new Promise((resolve) => { release = () => resolve({ surahNumber: 1, ayahNumber: 1, updatedAt: '2026-01-01T00:00:00.000Z' }); })); render(<QuranReader />); const button = await screen.findByRole('button', { name: 'Burada kaldım' }); fireEvent.click(button); fireEvent.click(button); expect(mocks.saveProgress).toHaveBeenCalledTimes(1); release(); expect(await screen.findByRole('button', { name: '1. sure · 1. ayet' })).toBeVisible();
  });
  it('isolates progress failure from canonical reading', async () => {
    mocks.saveProgress.mockRejectedValue(new Error('failed')); render(<QuranReader />); fireEvent.click(await screen.findByRole('button', { name: 'Burada kaldım' })); expect(await screen.findByText(/Okuma konumu kaydedilemedi/)).toBeVisible(); expect(screen.getByText(exactArabic)).toBeVisible();
  });
  it('loads cursor bookmark pages, deduplicates and navigates to a saved ayah', async () => {
    mocks.bookmarks.mockResolvedValueOnce({ items: [saved], nextCursor: 'next', translationSource: null }).mockResolvedValueOnce({ items: [saved], nextCursor: null, translationSource: null }); render(<QuranReader />); fireEvent.click(await screen.findByRole('button', { name: /Al-Baqara · 1/ })); expect(mocks.bookmarks).toHaveBeenNthCalledWith(2, mocks.auth.firebaseUser, 'next'); expect(await screen.findByText('الم')).toBeVisible();
  });
  it('optimistically bookmarks and unbookmarks with accessible state', async () => {
    render(<QuranReader />); const add = await screen.findByRole('button', { name: /ayeti kaydet/ }); fireEvent.click(add); expect(add).toHaveAttribute('aria-pressed', 'true'); await waitFor(() => expect(mocks.addBookmark).toHaveBeenCalledTimes(1)); fireEvent.click(screen.getByRole('button', { name: /ayeti kayıttan kaldır/ })); await waitFor(() => expect(mocks.removeBookmark).toHaveBeenCalledTimes(1));
  });
  it('rolls back a failed bookmark mutation without breaking reading', async () => {
    mocks.addBookmark.mockRejectedValue(new Error('failed')); render(<QuranReader />); fireEvent.click(await screen.findByRole('button', { name: /ayeti kaydet/ })); expect(await screen.findByText(/Ayet kaydı güncellenemedi/)).toBeVisible(); expect(screen.getByRole('button', { name: /ayeti kaydet/ })).toHaveAttribute('aria-pressed', 'false'); expect(screen.getByText(exactArabic)).toBeVisible();
  });
  it('prevents rapid duplicate bookmark mutations', async () => {
    let release!: () => void; mocks.addBookmark.mockReturnValue(new Promise<void>((resolve) => { release = resolve; })); render(<QuranReader />); const button = await screen.findByRole('button', { name: /ayeti kaydet/ }); fireEvent.click(button); fireEvent.click(button); expect(mocks.addBookmark).toHaveBeenCalledTimes(1); await act(async () => release());
  });
  it('keeps reviewed audio data out of the V1 user surface', async () => {
    mocks.reciters.mockResolvedValue({ items: [{ code: 'reviewed', displayName: 'Reviewed', nameArabic: null, countryCode: null }] }); mocks.tracks.mockResolvedValue({ surahNumber: 1, items: [{ reciter: { code: 'reviewed', displayName: 'Reviewed', nameArabic: null, countryCode: null }, mimeType: 'audio/mpeg', durationMs: null, playbackUrl: 'https://media.example.test/reviewed.mp3', source: { code: 'approved', name: 'Approved source', provider: null, sourceUrl: null, licenseName: null, licenseUrl: null, version: null, attributionText: null } }] }); render(<QuranReader />); await screen.findByText(exactArabic); expect(mocks.tracks).toHaveBeenCalled(); expect(screen.queryByLabelText('Okuyucu')).not.toBeInTheDocument(); expect(document.querySelector('audio')).toBeNull();
  });
  it('isolates deferred audio discovery failure from reading', async () => {
    mocks.tracks.mockRejectedValue(new Error('failed')); render(<QuranReader />); expect(await screen.findByText(exactArabic)).toBeVisible(); expect(screen.queryByText('Sesli okuma bilgisi alınamadı.')).not.toBeInTheDocument();
  });
  it('supports previous/next boundaries and the labelled selector', async () => {
    render(<QuranReader />); await screen.findByText(exactArabic); expect(screen.getByRole('button', { name: 'Önceki sure' })).toBeDisabled(); fireEvent.change(screen.getByLabelText('Sure seç'), { target: { value: '2' } }); expect(await screen.findByText('الم')).toBeVisible(); expect(screen.getByRole('button', { name: 'Sonraki sure' })).toBeDisabled();
  });
  it('shows list retry and controlled not-found states', async () => {
    mocks.list.mockRejectedValueOnce(new Error('Geçici hata')).mockResolvedValueOnce(surahs); render(<QuranReader />); fireEvent.click(await screen.findByRole('button', { name: 'Tekrar Dene' })); expect(await screen.findByText(exactArabic)).toBeVisible(); mocks.detail.mockRejectedValue(new ApiClientError(404, 'hidden')); fireEvent.change(screen.getByLabelText('Sure seç'), { target: { value: '2' } }); expect(await screen.findByRole('heading', { name: 'Sure bulunamadı.' })).toBeVisible();
  });
  it('does not create an anonymous identity or call private APIs while signed out', () => {
    Object.assign(mocks.auth, { status: 'unauthenticated', firebaseUser: null }); render(<QuranReader />); expect(screen.getByRole('link', { name: 'Devam Et' })).toHaveAttribute('href', '/login?returnTo=%2Fquran'); expect(mocks.list).not.toHaveBeenCalled(); expect(mocks.progress).not.toHaveBeenCalled(); expect(mocks.bookmarks).not.toHaveBeenCalled();
  });
  it('falls back safely from invalid deep links', async () => {
    window.history.replaceState(null, '', '/quran?surah=nope&ayah=-1'); render(<QuranReader />); expect(await screen.findByText(exactArabic)).toBeVisible(); expect(mocks.detail).toHaveBeenCalledWith(mocks.auth.firebaseUser, 1, 'tr.yazir');
  });
});
