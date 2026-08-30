import { act, fireEvent, render, screen } from '@testing-library/react';
import { ApiClientError } from '@/lib/api-client';
import { PrayerExperience } from './prayer-experience';

const mocks = vi.hoisted(() => ({
  countries: vi.fn(), cities: vi.fn(), districts: vi.fn(), districtDaily: vi.fn(),
  districtRange: vi.fn(), qibla: vi.fn(),
  auth: { status: 'ready', firebaseUser: { uid: 'safe' } } as { status: string; firebaseUser: { uid: string } | null },
}));
vi.mock('@/auth/auth-provider', () => ({ useAuth: () => mocks.auth }));
vi.mock('@/prayer/prayer-api', () => ({ prayerApi: mocks }));
vi.mock('@/components/shell/app-shell', () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PageHeader: ({ title }: { title: string }) => <h1>{title}</h1>,
}));

const country = { id: '2', name: 'Türkiye' };
const city = { id: '540', name: 'İzmir' };
const district = { id: '1', name: 'Bornova' };
const day = {
  date: '2026-08-30',
  times: { imsak: '05:01', sunrise: '06:30', dhuhr: '13:05', asr: '16:45', maghrib: '19:30', isha: '20:55' },
  provider: { code: 'emushaf', name: 'Ezan Vakti', sourceUrl: 'https://ezanvakti.emushaf.net' },
};
const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => values.set(key, value),
  removeItem: (key: string) => values.delete(key), clear: () => values.clear(), key: () => null,
  get length() { return values.size; },
};
Object.defineProperty(window, 'localStorage', { configurable: true, value: storage });
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });

let geolocationSuccess: PositionCallback;
let geolocationFailure: PositionErrorCallback;

describe('PrayerExperience', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    Object.assign(mocks.auth, { status: 'ready', firebaseUser: { uid: 'safe' } });
    mocks.countries.mockResolvedValue({ items: [country] });
    mocks.cities.mockResolvedValue({ items: [city] });
    mocks.districts.mockResolvedValue({ items: [district] });
    mocks.districtDaily.mockResolvedValue(day);
    mocks.districtRange.mockResolvedValue({ items: [day], provider: day.provider });
    mocks.qibla.mockResolvedValue({ latitude: 41, longitude: 29, bearingDegrees: 151.64 });
    setGeolocation();
  });

  it('loads countries and defaults to Türkiye without requesting geolocation', async () => {
    render(<PrayerExperience />);
    expect(await screen.findByRole('option', { name: 'Türkiye' })).toBeVisible();
    expect(mocks.cities).toHaveBeenCalledWith(mocks.auth.firebaseUser, '2');
    expect(navigator.geolocation.getCurrentPosition).not.toHaveBeenCalled();
  });

  it('loads districts, resets the old district, and loads prayer times', async () => {
    render(<PrayerExperience />);
    const citySelect = await selectDistrict();
    expect(await screen.findByText('05:01')).toBeVisible();
    expect(mocks.districtDaily).toHaveBeenCalledWith(mocks.auth.firebaseUser, expect.objectContaining({ districtId: '1' }));
    expect(localStorage.getItem('islam-sevgisi:prayer-location:v1')).toContain('Bornova');
    fireEvent.change(citySelect, { target: { value: '' } });
    expect(screen.getByLabelText('İlçe')).toHaveValue('');
  });

  it('restores the persisted normalized location and prayer times', async () => {
    localStorage.setItem('islam-sevgisi:prayer-location:v1', JSON.stringify({ country, city, district }));
    render(<PrayerExperience />);
    expect(await screen.findByText('05:01')).toBeVisible();
    expect(screen.getByLabelText('İlçe')).toHaveValue('1');
  });

  it('renders a location API error and a network prayer error', async () => {
    mocks.countries.mockRejectedValueOnce(new Error('network'));
    const first = render(<PrayerExperience />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Konum listesi yüklenemedi');
    first.unmount();
    mocks.countries.mockResolvedValue({ items: [country] });
    mocks.districtDaily.mockRejectedValue(new Error('network'));
    render(<PrayerExperience />);
    await selectDistrict();
    expect(await screen.findByText('Namaz vakti isteği tamamlanamadı.')).toBeVisible();
  });

  it('shows an unsupported message when browser geolocation is unavailable', async () => {
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: undefined });
    render(<PrayerExperience />);
    await screen.findByRole('option', { name: 'Türkiye' });
    fireEvent.click(screen.getByRole('button', { name: 'Konumumu Kullan' }));
    expect(screen.getByText('Bu tarayıcı konum özelliğini desteklemiyor.')).toBeVisible();
  });

  it.each([
    [1, 'Konum izni reddedildi.'],
    [2, 'Tarayıcı konumu belirleyemedi.'],
    [3, 'Konum isteği zaman aşımına uğradı.'],
  ])('maps geolocation error code %s independently', async (code, message) => {
    render(<PrayerExperience />);
    fireEvent.click(screen.getByRole('button', { name: 'Konumumu Kullan' }));
    act(() => geolocationFailure({ code } as GeolocationPositionError));
    expect(await screen.findByText(message)).toBeVisible();
    expect(mocks.qibla).not.toHaveBeenCalled();
  });

  it('keeps qibla loading independent from district prayer loading', async () => {
    const prayer = deferred<typeof day>();
    const qibla = deferred<{ latitude: number; longitude: number; bearingDegrees: number }>();
    mocks.districtDaily.mockReturnValue(prayer.promise);
    mocks.districtRange.mockReturnValue(new Promise(() => undefined));
    mocks.qibla.mockReturnValue(qibla.promise);
    render(<PrayerExperience />);
    await selectDistrict();
    expect(screen.getByLabelText('Namaz vakitleri yükleniyor')).toBeVisible();
    requestQibla();
    expect(screen.getByLabelText('Kıble açısı hesaplanıyor')).toBeVisible();
    await act(async () => qibla.resolve({ latitude: 41, longitude: 29, bearingDegrees: 151.64 }));
    expect(await screen.findByText('151.6°')).toBeVisible();
    expect(screen.getByLabelText('Namaz vakitleri yükleniyor')).toBeVisible();
  });

  it('keeps qibla usable when the prayer provider is unavailable', async () => {
    mocks.districtDaily.mockRejectedValue(new ApiClientError(503, 'safe'));
    render(<PrayerExperience />);
    await selectDistrict();
    expect(await screen.findByText('Namaz vakti sağlayıcısına geçici olarak ulaşılamadı.')).toBeVisible();
    requestQibla();
    expect(await screen.findByText('151.6°')).toBeVisible();
  });

  it('keeps daily prayer times visible when the range request fails', async () => {
    mocks.districtRange.mockRejectedValue(new ApiClientError(502, 'safe'));
    render(<PrayerExperience />);
    await selectDistrict();
    expect(await screen.findByText('05:01')).toBeVisible();
  });

  it.each([
    [502, 'Namaz vakti sağlayıcısına geçici olarak ulaşılamadı.'],
    [503, 'Namaz vakti sağlayıcısına geçici olarak ulaşılamadı.'],
    [400, 'Konum veya tarih isteği doğrulanamadı.'],
    [403, 'Bu servis mevcut hesap durumu için kullanılamıyor.'],
  ])('renders the existing prayer error copy for HTTP %s', async (status, message) => {
    mocks.districtDaily.mockRejectedValue(new ApiClientError(status, 'safe'));
    render(<PrayerExperience />);
    await selectDistrict();
    expect(await screen.findByText(message)).toBeVisible();
  });

  it('retries a failed prayer request with the selected district', async () => {
    mocks.districtDaily.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(day);
    render(<PrayerExperience />);
    await selectDistrict();
    fireEvent.click(await screen.findByRole('button', { name: 'Tekrar Dene' }));
    expect(await screen.findByText('05:01')).toBeVisible();
    expect(mocks.districtDaily).toHaveBeenCalledTimes(2);
  });

  it('shows an honest no-data state for an empty requested date', async () => {
    mocks.districtDaily.mockResolvedValue(undefined);
    render(<PrayerExperience />);
    await selectDistrict();
    expect(await screen.findByText('Sağlayıcı bu tarih aralığı için veri döndürmedi.')).toBeVisible();
  });

  it('isolates qibla failure from prayer times and retries qibla', async () => {
    mocks.qibla.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({ latitude: 41, longitude: 29, bearingDegrees: 151.64 });
    render(<PrayerExperience />);
    await selectDistrict();
    expect(await screen.findByText('05:01')).toBeVisible();
    requestQibla();
    expect(await screen.findByText('Kıble açısı hesaplanamadı.')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Tekrar Dene' }));
    expect(await screen.findByText('151.6°')).toBeVisible();
    expect(screen.getByText('05:01')).toBeVisible();
  });

  it('never persists, logs, or renders precise geolocation coordinates', async () => {
    const setItem = vi.spyOn(storage, 'setItem');
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    render(<PrayerExperience />);
    requestQibla();
    expect(await screen.findByText('151.6°')).toBeVisible();
    expect(setItem).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    expect(document.body.textContent).not.toContain('41, 29');
    log.mockRestore();
  });

  it('preserves lazy unauthenticated behavior', () => {
    Object.assign(mocks.auth, { status: 'unauthenticated', firebaseUser: null });
    render(<PrayerExperience />);
    expect(screen.getByRole('link', { name: /Misafir/ })).toHaveAttribute('href', '/login?returnTo=%2Fprayer-times');
    expect(mocks.countries).not.toHaveBeenCalled();
  });
});

function setGeolocation() {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
    getCurrentPosition: vi.fn((success: PositionCallback, failure: PositionErrorCallback) => {
      geolocationSuccess = success; geolocationFailure = failure;
    }),
  } });
}

async function selectDistrict() {
  const citySelect = await screen.findByLabelText('İl');
  fireEvent.change(citySelect, { target: { value: '540' } });
  await screen.findByRole('option', { name: 'Bornova' });
  fireEvent.change(screen.getByLabelText('İlçe'), { target: { value: '1' } });
  return citySelect;
}

function requestQibla() {
  fireEvent.click(screen.getByRole('button', { name: 'Konumumu Kullan' }));
  act(() => geolocationSuccess({ coords: { latitude: 41, longitude: 29 } } as GeolocationPosition));
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}
