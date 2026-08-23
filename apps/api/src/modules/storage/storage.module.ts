import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DisabledObjectStorageAdapter } from './disabled-object-storage.adapter';
import { OBJECT_STORAGE, ObjectStoragePort } from './object-storage.port';
import { S3ObjectStorageAdapter } from './s3-object-storage.adapter';

@Module({
  providers: [{
    provide: OBJECT_STORAGE,
    inject: [ConfigService],
    useFactory: (config: ConfigService): ObjectStoragePort => {
      if (!config.get<boolean>('STORAGE_ENABLED')) return new DisabledObjectStorageAdapter(config.get<string>('MEDIA_PUBLIC_BASE_URL'));
      return new S3ObjectStorageAdapter({
        bucket: config.getOrThrow<string>('S3_BUCKET'), region: config.getOrThrow<string>('S3_REGION'),
        endpoint: config.get<string>('S3_ENDPOINT'), forcePathStyle: config.getOrThrow<boolean>('S3_FORCE_PATH_STYLE'),
        publicBaseUrl: config.getOrThrow<string>('MEDIA_PUBLIC_BASE_URL'),
        uploadUrlTtlSeconds: config.getOrThrow<number>('MEDIA_UPLOAD_URL_TTL_SECONDS'),
      });
    },
  }],
  exports: [OBJECT_STORAGE],
})
export class StorageModule {}
