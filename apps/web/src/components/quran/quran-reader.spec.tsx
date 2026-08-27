import { fireEvent, render, screen } from '@testing-library/react';
import { ApiClientError } from '@/lib/api-client';
import { QuranReader } from './quran-reader';

const mocks = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), auth: { status: 'ready', firebaseUser: { uid: 'safe' } } }));
vi.mock('@/auth/auth-provider', () => ({ useAuth: () => mocks.auth }));
vi.mock('@/quran/quran-api', () => ({ quranApi: { listSurahs: mocks.list, getSurah: mocks.detail } }));
vi.mock('@/components/shell/app-shell', () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>, PageHeader: ({ title }: { title: string }) => <h1>{title}</h1> }));
const surahs = [
  { number: 1, nameArabic: 'الفاتحة', nameLatin: 'Al-Fatiha', nameTurkish: null, ayahCount: 1, revelationType: 'MECCAN', revelationOrder: 5 },
  { number: 2, nameArabic: 'البقرة', nameLatin: 'Al-Baqara', nameTurkish: null, ayahCount: 1, revelationType: 'MEDINAN', revelationOrder: 87 },
] as const;
const exactArabic = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
const detail = (number: 1 | 2) => ({ ...surahs[number - 1], arabicSource: { code: 'tanzil-uthmani-1.1', name: 'Tanzil Uthmani', publisher: 'Tanzil Project', sourceUrl: 'https://tanzil.net/', licenseName: 'CC BY 3.0', licenseUrl: null, version: '1.1', attributionText: 'Tanzil Project' }, translationSource: null, ayahs: [{ number: 1, globalNumber: number, arabicText: number === 1 ? exactArabic : 'الم', transliteration: null, translation: null }] });

describe('QuranReader', () => {
  beforeEach(() => { vi.clearAllMocks(); Object.assign(mocks.auth, { status: 'ready', firebaseUser: { uid: 'safe' } }); mocks.list.mockResolvedValue(surahs); mocks.detail.mockImplementation((_user, number) => Promise.resolve(detail(number))); });
  it('loads real surahs, selects the first, preserves exact Arabic and attribution', async () => { render(<QuranReader />); expect(await screen.findByText(exactArabic)).toHaveAttribute('dir', 'rtl'); expect(screen.getByRole('button', { name: /Al-Baqara/ })).toBeVisible(); expect(screen.getByText(/Metin kaynağı:/)).toHaveTextContent('Tanzil Uthmani — 1.1'); expect(document.body.textContent).not.toMatch(/meal olan Allah|Demo konum|Sesli okuma/i); expect(document.querySelector('[dangerouslySetInnerHTML]')).toBeNull(); });
  it('selects another surah and supports previous/next boundaries', async () => { render(<QuranReader />); await screen.findByText(exactArabic); expect(screen.getByRole('button', { name: 'Önceki sure' })).toBeDisabled(); fireEvent.click(screen.getByRole('button', { name: 'Sonraki sure' })); expect(await screen.findByText('الم')).toBeVisible(); expect(screen.getByRole('button', { name: 'Sonraki sure' })).toBeDisabled(); fireEvent.click(screen.getByRole('button', { name: 'Önceki sure' })); expect(await screen.findByText(exactArabic)).toBeVisible(); });
  it('supports the labelled compact selector', async () => { render(<QuranReader />); await screen.findByText(exactArabic); fireEvent.change(screen.getByLabelText('Sure seç'), { target: { value: '2' } }); expect(await screen.findByText('الم')).toBeVisible(); expect(mocks.detail).toHaveBeenLastCalledWith(mocks.auth.firebaseUser, 2); });
  it('shows list errors and retries safely', async () => { mocks.list.mockRejectedValueOnce(new Error('Geçici hata')).mockResolvedValueOnce(surahs); render(<QuranReader />); expect(await screen.findByText('Geçici hata')).toBeVisible(); fireEvent.click(screen.getByRole('button', { name: 'Tekrar Dene' })); expect(await screen.findByText(exactArabic)).toBeVisible(); });
  it('shows a controlled not-found state', async () => { mocks.detail.mockRejectedValue(new ApiClientError(404, 'hidden')); render(<QuranReader />); expect(await screen.findByRole('heading', { name: 'Sure bulunamadı.' })).toBeVisible(); expect(screen.getByText(/mevcut değil veya görüntülenemiyor/)).toBeVisible(); });
  it('does not create an anonymous identity for signed-out readers', () => { Object.assign(mocks.auth, { status: 'unauthenticated', firebaseUser: null }); render(<QuranReader />); expect(screen.getByRole('link', { name: 'Devam Et' })).toHaveAttribute('href', '/login?returnTo=%2Fquran'); expect(mocks.list).not.toHaveBeenCalled(); });
  it('renders honest empty states', async () => { mocks.list.mockResolvedValue([]); render(<QuranReader />); expect(await screen.findByText('Quran verisi kullanılamıyor.')).toBeVisible(); });
});
