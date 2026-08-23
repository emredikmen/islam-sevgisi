export const OBJECT_STORAGE = Symbol('OBJECT_STORAGE');

export interface PresignedUpload {
  url: string;
  headers: Record<string, string>;
}

export interface StoredObjectMetadata {
  sizeBytes: number;
  contentType: string | null;
}

export interface ObjectStoragePort {
  createPresignedUpload(storageKey: string, contentType: string, sizeBytes: number): Promise<PresignedUpload>;
  headObject(storageKey: string): Promise<StoredObjectMetadata | null>;
  deleteObject(storageKey: string): Promise<void>;
  getPublicUrl(storageKey: string): string;
}
