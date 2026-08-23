import { MediaUploadStatus, PostMediaType } from '@islam-sevgisi/shared';
import { BadRequestException, ConflictException, ForbiddenException, GoneException, Inject, Injectable, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { ProfileService } from '../../user/services/profile.service';
import { UserService } from '../../user/services/user.service';
import { OBJECT_STORAGE, ObjectStoragePort } from '../../storage/object-storage.port';
import { StorageUnavailableError } from '../../storage/storage-unavailable.error';
import { CreateMediaUploadDto } from '../dto/create-media-upload.dto';
import { MediaUploadIntentResponseDto, MediaUploadStatusResponseDto } from '../dto/media-upload-response.dto';
import { MediaUploadRepository } from '../repositories/media-upload.repository';

const MIME_TYPES: Record<PostMediaType, readonly string[]> = {
  [PostMediaType.IMAGE]: ['image/jpeg', 'image/png', 'image/webp'],
  [PostMediaType.VIDEO]: ['video/mp4', 'video/quicktime'],
};

@Injectable()
export class MediaUploadService {
  constructor(
    private readonly uploads: MediaUploadRepository, private readonly users: UserService,
    private readonly profiles: ProfileService, private readonly config: ConfigService,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStoragePort,
  ) {}

  async create(identity: AuthenticatedIdentity, input: CreateMediaUploadDto): Promise<MediaUploadIntentResponseDto> {
    const user = await this.requireMediaUser(identity);
    this.requireStorage();
    this.validateMetadata(input.mediaType, input.mimeType, input.sizeBytes);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + this.config.getOrThrow<number>('MEDIA_UPLOAD_SESSION_TTL_MINUTES') * 60_000);
    const storageKey = this.createStorageKey(user.id, now);
    const upload = await this.uploads.save(this.uploads.create({ ownerUserId: user.id, storageKey, mediaType: input.mediaType,
      mimeType: input.mimeType, expectedSizeBytes: input.sizeBytes, actualSizeBytes: null, status: MediaUploadStatus.PENDING,
      expiresAt, completedAt: null, attachedAt: null }));
    try {
      const presigned = await this.storage.createPresignedUpload(storageKey, input.mimeType, input.sizeBytes);
      return { uploadId: upload.id, uploadUrl: presigned.url, method: 'PUT', headers: presigned.headers, expiresAt: expiresAt.toISOString() };
    } catch (error: unknown) {
      upload.status = MediaUploadStatus.ABORTED;
      await this.uploads.save(upload);
      throw this.storageFailure(error);
    }
  }

  async complete(identity: AuthenticatedIdentity, uploadId: string): Promise<MediaUploadStatusResponseDto> {
    const user = await this.requireMediaUser(identity);
    this.requireStorage();
    const upload = await this.uploads.findOwned(uploadId, user.id);
    if (!upload) throw new NotFoundException('Media upload not found');
    if (upload.status === MediaUploadStatus.READY || upload.status === MediaUploadStatus.ATTACHED) return { uploadId, status: upload.status };
    if (upload.status === MediaUploadStatus.ABORTED) throw new ConflictException('Media upload was aborted');
    if (upload.expiresAt.getTime() <= Date.now()) throw new GoneException('Media upload expired');
    let object;
    try { object = await this.storage.headObject(upload.storageKey); } catch (error: unknown) { throw this.storageFailure(error); }
    if (!object) throw new ConflictException('Uploaded object was not found');
    if (object.sizeBytes !== upload.expectedSizeBytes || object.sizeBytes > this.maxBytes(upload.mediaType) || object.contentType !== upload.mimeType) {
      try { await this.storage.deleteObject(upload.storageKey); } catch { /* best-effort invalid object cleanup */ }
      throw new BadRequestException('Uploaded object metadata does not match the upload intent');
    }
    upload.status = MediaUploadStatus.READY; upload.actualSizeBytes = object.sizeBytes; upload.completedAt = new Date();
    await this.uploads.save(upload);
    return { uploadId, status: MediaUploadStatus.READY };
  }

  async abort(identity: AuthenticatedIdentity, uploadId: string): Promise<void> {
    const user = await this.requireMediaUser(identity);
    this.requireStorage();
    const upload = await this.uploads.findOwned(uploadId, user.id);
    if (!upload) throw new NotFoundException('Media upload not found');
    if (upload.status === MediaUploadStatus.ATTACHED) throw new ConflictException('Attached media cannot be aborted');
    if (upload.status === MediaUploadStatus.ABORTED) return;
    try { await this.storage.deleteObject(upload.storageKey); } catch (error: unknown) { throw this.storageFailure(error); }
    upload.status = MediaUploadStatus.ABORTED;
    await this.uploads.save(upload);
  }

  private async requireMediaUser(identity: AuthenticatedIdentity) {
    const user = await this.users.requireActiveRegisteredByFirebaseUid(identity.firebaseUid);
    if (!await this.profiles.findByUserId(user.id)) throw new ForbiddenException('Profile onboarding is required before managing media');
    return user;
  }
  private validateMetadata(type: PostMediaType, mimeType: string, sizeBytes: number): void {
    if (!MIME_TYPES[type].includes(mimeType)) throw new BadRequestException('Media type and MIME type are not supported together');
    if (sizeBytes <= 0 || sizeBytes > this.maxBytes(type)) throw new BadRequestException('Media size exceeds the allowed limit');
  }
  private maxBytes(type: PostMediaType): number {
    return this.config.getOrThrow<number>(type === PostMediaType.IMAGE ? 'MEDIA_MAX_IMAGE_BYTES' : 'MEDIA_MAX_VIDEO_BYTES');
  }
  private createStorageKey(userId: string, now: Date): string {
    return `media/${userId}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}/${randomUUID()}`;
  }
  private requireStorage(): void {
    if (!this.config.get<boolean>('STORAGE_ENABLED')) throw new ServiceUnavailableException('Media storage is unavailable');
  }
  private storageFailure(error: unknown): ServiceUnavailableException {
    if (error instanceof StorageUnavailableError) return new ServiceUnavailableException('Media storage is unavailable');
    return new ServiceUnavailableException('Media storage operation failed');
  }
}
