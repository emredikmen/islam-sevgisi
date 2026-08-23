import { Injectable } from '@nestjs/common';
import { ObjectStoragePort, PresignedUpload, StoredObjectMetadata } from './object-storage.port';
import { StorageUnavailableError } from './storage-unavailable.error';

@Injectable()
export class DisabledObjectStorageAdapter implements ObjectStoragePort {
  constructor(private readonly publicBaseUrl?: string) {}
  createPresignedUpload(): Promise<PresignedUpload> { return Promise.reject(new StorageUnavailableError()); }
  headObject(): Promise<StoredObjectMetadata | null> { return Promise.reject(new StorageUnavailableError()); }
  deleteObject(): Promise<void> { return Promise.reject(new StorageUnavailableError()); }
  getPublicUrl(storageKey: string): string {
    if (!this.publicBaseUrl) throw new StorageUnavailableError();
    return `${this.publicBaseUrl.replace(/\/+$/, '')}/${storageKey.split('/').map(encodeURIComponent).join('/')}`;
  }
}
