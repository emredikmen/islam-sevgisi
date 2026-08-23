import { DeleteObjectCommand, HeadObjectCommand, NotFound, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ObjectStoragePort, PresignedUpload, StoredObjectMetadata } from './object-storage.port';

export interface S3StorageOptions {
  bucket: string;
  region: string;
  endpoint?: string;
  forcePathStyle: boolean;
  publicBaseUrl: string;
  uploadUrlTtlSeconds: number;
}

export class S3ObjectStorageAdapter implements ObjectStoragePort {
  private readonly client: S3Client;
  constructor(private readonly options: S3StorageOptions) {
    this.client = new S3Client({ region: options.region, endpoint: options.endpoint, forcePathStyle: options.forcePathStyle });
  }

  async createPresignedUpload(storageKey: string, contentType: string, sizeBytes: number): Promise<PresignedUpload> {
    const command = new PutObjectCommand({ Bucket: this.options.bucket, Key: storageKey, ContentType: contentType, ContentLength: sizeBytes });
    const url = await getSignedUrl(this.client, command, { expiresIn: this.options.uploadUrlTtlSeconds });
    return { url, headers: { 'Content-Type': contentType } };
  }

  async headObject(storageKey: string): Promise<StoredObjectMetadata | null> {
    try {
      const result = await this.client.send(new HeadObjectCommand({ Bucket: this.options.bucket, Key: storageKey }));
      if (result.ContentLength === undefined) return null;
      return { sizeBytes: result.ContentLength, contentType: result.ContentType ?? null };
    } catch (error: unknown) {
      if (error instanceof NotFound || this.isNotFound(error)) return null;
      throw error;
    }
  }

  async deleteObject(storageKey: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.options.bucket, Key: storageKey }));
  }

  getPublicUrl(storageKey: string): string {
    const encodedKey = storageKey.split('/').map(encodeURIComponent).join('/');
    return `${this.options.publicBaseUrl.replace(/\/+$/, '')}/${encodedKey}`;
  }

  private isNotFound(error: unknown): boolean {
    if (typeof error !== 'object' || error === null) return false;
    const record = error as { name?: unknown; $metadata?: { httpStatusCode?: unknown } };
    return record.name === 'NotFound' || record.name === 'NoSuchKey' || record.$metadata?.httpStatusCode === 404;
  }
}
