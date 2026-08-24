import { ServiceUnavailableException } from '@nestjs/common';
import { ObjectStoragePort } from '../../storage/object-storage.port';
import { StorageUnavailableError } from '../../storage/storage-unavailable.error';
import { QuranAudioUrlResolver } from './quran-audio-url.resolver';

describe('QuranAudioUrlResolver', () => {
  const storage = { getPublicUrl: jest.fn((key: string) => `https://media.example.test/${key}`) } as unknown as jest.Mocked<ObjectStoragePort>;
  const resolver = new QuranAudioUrlResolver(storage);
  beforeEach(() => jest.clearAllMocks());
  it('resolves storage key through the existing storage port', () => { expect(resolver.resolve({ storageKey: 'quran/audio/1.mp3', externalUrl: null })).toBe('https://media.example.test/quran/audio/1.mp3'); expect(storage.getPublicUrl.mock.calls).toHaveLength(1); });
  it.each(['https://audio.example.test/1.mp3', 'http://audio.example.test/1.mp3'])('supports reviewed public URL %s', (externalUrl) => expect(resolver.resolve({ storageKey: null, externalUrl })).toBe(externalUrl));
  it.each(['ftp://example.test/1.mp3', 'file:///secret', 'https://user:password@example.test/1.mp3', 'https://example.test/1.mp3?token=secret'])('rejects unsafe URL %s', (externalUrl) => expect(() => resolver.resolve({ storageKey: null, externalUrl })).toThrow(ServiceUnavailableException));
  it('rejects both or neither locator', () => { expect(() => resolver.resolve({ storageKey: 'key', externalUrl: 'https://example.test' })).toThrow(ServiceUnavailableException); expect(() => resolver.resolve({ storageKey: null, externalUrl: null })).toThrow(ServiceUnavailableException); });
  it('maps disabled storage without leaking its error', () => { storage.getPublicUrl.mockImplementationOnce(() => { throw new StorageUnavailableError(); }); expect(() => resolver.resolve({ storageKey: 'key', externalUrl: null })).toThrow('Quran audio storage is unavailable'); });
  it('is deterministic', () => { const locator = { storageKey: null, externalUrl: 'https://example.test/1.mp3' }; expect(resolver.resolve(locator)).toBe(resolver.resolve(locator)); });
});
