import { Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { OBJECT_STORAGE, ObjectStoragePort } from '../../storage/object-storage.port';
import { StorageUnavailableError } from '../../storage/storage-unavailable.error';

@Injectable()
export class QuranAudioUrlResolver {
  constructor(@Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort) {}
  resolve(locator: { storageKey: string | null; externalUrl: string | null }): string {
    if (Boolean(locator.storageKey) === Boolean(locator.externalUrl)) throw new ServiceUnavailableException('Quran audio locator is unavailable');
    if (locator.storageKey) {
      try { return this.storage.getPublicUrl(locator.storageKey); }
      catch (error: unknown) { if (error instanceof StorageUnavailableError) throw new ServiceUnavailableException('Quran audio storage is unavailable'); throw new ServiceUnavailableException('Quran audio playback is unavailable'); }
    }
    try {
      const url = new URL(locator.externalUrl!);
      if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error();
      for (const key of url.searchParams.keys()) if (/token|secret|signature|credential|access[_-]?key/iu.test(key)) throw new Error();
      return locator.externalUrl!;
    } catch { throw new ServiceUnavailableException('Quran audio playback is unavailable'); }
  }
}
