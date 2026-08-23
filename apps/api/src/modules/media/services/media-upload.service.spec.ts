/* eslint-disable @typescript-eslint/no-unnecessary-type-assertion, @typescript-eslint/no-unsafe-return, @typescript-eslint/unbound-method */
import { MediaUploadStatus, PostMediaType, UserType } from '@islam-sevgisi/shared';
import { BadRequestException, ConflictException, ForbiddenException, GoneException, NotFoundException, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { ObjectStoragePort } from '../../storage/object-storage.port';
import { Profile } from '../../user/entities/profile.entity';
import { User } from '../../user/entities/user.entity';
import { ProfileService } from '../../user/services/profile.service';
import { UserService } from '../../user/services/user.service';
import { MediaUpload } from '../entities/media-upload.entity';
import { MediaUploadRepository } from '../repositories/media-upload.repository';
import { MediaUploadService } from './media-upload.service';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const UPLOAD_ID = '22222222-2222-4222-8222-222222222222';
const identity: AuthenticatedIdentity = { firebaseUid: 'uid', signInProvider: 'password', isAnonymous: false };

describe('MediaUploadService', () => {
  let uploads: jest.Mocked<MediaUploadRepository>;
  let users: jest.Mocked<UserService>;
  let profiles: jest.Mocked<ProfileService>;
  let storage: jest.Mocked<ObjectStoragePort>;
  let enabled = true;
  let service: MediaUploadService;

  beforeEach(() => {
    enabled = true;
    uploads = { create: jest.fn((input) => Object.assign(new MediaUpload(), { id: UPLOAD_ID }, input)), save: jest.fn(async (upload) => upload), findOwned: jest.fn() } as unknown as jest.Mocked<MediaUploadRepository>;
    users = { requireActiveRegisteredByFirebaseUid: jest.fn().mockResolvedValue(Object.assign(new User(), { id: USER_ID, userType: UserType.REGISTERED })) } as unknown as jest.Mocked<UserService>;
    profiles = { findByUserId: jest.fn().mockResolvedValue(new Profile()) } as unknown as jest.Mocked<ProfileService>;
    storage = { createPresignedUpload: jest.fn().mockResolvedValue({ url: 'https://signed.example/upload?redacted', headers: { 'Content-Type': 'image/jpeg' } }),
      headObject: jest.fn(), deleteObject: jest.fn(), getPublicUrl: jest.fn() } as jest.Mocked<ObjectStoragePort>;
    const config = { get: jest.fn((key: string) => key === 'STORAGE_ENABLED' ? enabled : undefined), getOrThrow: jest.fn((key: string) => ({
      MEDIA_UPLOAD_SESSION_TTL_MINUTES: 60, MEDIA_MAX_IMAGE_BYTES: 10_485_760, MEDIA_MAX_VIDEO_BYTES: 104_857_600,
    })[key]) } as unknown as jest.Mocked<ConfigService>;
    service = new MediaUploadService(uploads, users, profiles, config, storage);
  });

  it.each([
    [PostMediaType.IMAGE, 'image/jpeg'], [PostMediaType.IMAGE, 'image/png'], [PostMediaType.IMAGE, 'image/webp'],
    [PostMediaType.VIDEO, 'video/mp4'], [PostMediaType.VIDEO, 'video/quicktime'],
  ])('creates %s intent for %s', async (mediaType, mimeType) => {
    const response = await service.create(identity, { mediaType, mimeType, sizeBytes: 100 });
    expect(response).toEqual(expect.objectContaining({ uploadId: UPLOAD_ID, method: 'PUT' }));
    expect(response).not.toHaveProperty('storageKey'); expect(response).not.toHaveProperty('bucket');
  });

  it('generates a server-owned traversal-safe storage key', async () => {
    await service.create(identity, { mediaType: PostMediaType.IMAGE, mimeType: 'image/jpeg', sizeBytes: 100 });
    const entity = uploads.create.mock.calls[0]?.[0];
    expect(entity?.storageKey).toMatch(new RegExp(`^media/${USER_ID}/\\d{4}/\\d{2}/[0-9a-f-]{36}$`));
    expect(entity?.storageKey).not.toContain('..');
  });

  it.each([
    [PostMediaType.IMAGE, 'video/mp4'], [PostMediaType.VIDEO, 'image/jpeg'], [PostMediaType.IMAGE, 'image/gif'],
  ])('rejects incompatible %s and %s', async (mediaType, mimeType) => {
    await expect(service.create(identity, { mediaType, mimeType, sizeBytes: 100 })).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each([[PostMediaType.IMAGE, 0], [PostMediaType.IMAGE, 10_485_761], [PostMediaType.VIDEO, 104_857_601]] as const)('rejects invalid %s size %s', async (mediaType, sizeBytes) => {
    const mimeType = mediaType === PostMediaType.IMAGE ? 'image/jpeg' : 'video/mp4';
    await expect(service.create(identity, { mediaType, mimeType, sizeBytes })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects guest through registered lifecycle authorization', async () => {
    users.requireActiveRegisteredByFirebaseUid.mockRejectedValue(new ForbiddenException());
    await expect(service.create(identity, { mediaType: PostMediaType.IMAGE, mimeType: 'image/jpeg', sizeBytes: 1 })).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('rejects a registered user without profile', async () => {
    profiles.findByUserId.mockResolvedValue(null);
    await expect(service.create(identity, { mediaType: PostMediaType.IMAGE, mimeType: 'image/jpeg', sizeBytes: 1 })).rejects.toBeInstanceOf(ForbiddenException);
  });
  it('returns controlled 503 when storage is disabled', async () => {
    enabled = false;
    await expect(service.create(identity, { mediaType: PostMediaType.IMAGE, mimeType: 'image/jpeg', sizeBytes: 1 })).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('completes PENDING upload after matching HEAD metadata', async () => {
    uploads.findOwned.mockResolvedValue(makeUpload()); storage.headObject.mockResolvedValue({ sizeBytes: 100, contentType: 'image/jpeg' });
    await expect(service.complete(identity, UPLOAD_ID)).resolves.toEqual({ uploadId: UPLOAD_ID, status: MediaUploadStatus.READY });
    expect(uploads.save).toHaveBeenCalledWith(expect.objectContaining({ actualSizeBytes: 100, status: MediaUploadStatus.READY }));
  });
  it('does not complete when object is missing', async () => {
    uploads.findOwned.mockResolvedValue(makeUpload()); storage.headObject.mockResolvedValue(null);
    await expect(service.complete(identity, UPLOAD_ID)).rejects.toBeInstanceOf(ConflictException);
  });
  it.each([[101, 'image/jpeg'], [100, 'image/png']] as const)('rejects mismatched object metadata %s/%s and deletes best-effort', async (sizeBytes, contentType) => {
    uploads.findOwned.mockResolvedValue(makeUpload()); storage.headObject.mockResolvedValue({ sizeBytes, contentType });
    await expect(service.complete(identity, UPLOAD_ID)).rejects.toBeInstanceOf(BadRequestException);
    expect(storage.deleteObject).toHaveBeenCalled();
  });
  it('hides another owner upload as 404', async () => { uploads.findOwned.mockResolvedValue(null); await expect(service.complete(identity, UPLOAD_ID)).rejects.toBeInstanceOf(NotFoundException); });
  it('rejects expired upload with 410', async () => { uploads.findOwned.mockResolvedValue(makeUpload({ expiresAt: new Date(0) })); await expect(service.complete(identity, UPLOAD_ID)).rejects.toBeInstanceOf(GoneException); });
  it.each([MediaUploadStatus.READY, MediaUploadStatus.ATTACHED])('completes %s idempotently without HEAD', async (status) => {
    uploads.findOwned.mockResolvedValue(makeUpload({ status })); await expect(service.complete(identity, UPLOAD_ID)).resolves.toEqual({ uploadId: UPLOAD_ID, status }); expect(storage.headObject).not.toHaveBeenCalled();
  });
  it('aborts PENDING or READY and deletes object before state transition', async () => {
    uploads.findOwned.mockResolvedValue(makeUpload({ status: MediaUploadStatus.READY })); await service.abort(identity, UPLOAD_ID);
    expect(storage.deleteObject).toHaveBeenCalled(); expect(uploads.save).toHaveBeenCalledWith(expect.objectContaining({ status: MediaUploadStatus.ABORTED }));
  });
  it('aborts ABORTED idempotently', async () => { uploads.findOwned.mockResolvedValue(makeUpload({ status: MediaUploadStatus.ABORTED })); await expect(service.abort(identity, UPLOAD_ID)).resolves.toBeUndefined(); expect(storage.deleteObject).not.toHaveBeenCalled(); });
  it('rejects abort of ATTACHED upload', async () => { uploads.findOwned.mockResolvedValue(makeUpload({ status: MediaUploadStatus.ATTACHED })); await expect(service.abort(identity, UPLOAD_ID)).rejects.toBeInstanceOf(ConflictException); });
  it('does not leak raw provider errors', async () => {
    uploads.findOwned.mockResolvedValue(makeUpload()); storage.headObject.mockRejectedValue(new Error('secret provider details'));
    await expect(service.complete(identity, UPLOAD_ID)).rejects.toEqual(expect.objectContaining({ message: 'Media storage operation failed' }));
  });
});

function makeUpload(overrides: Partial<MediaUpload> = {}): MediaUpload {
  return Object.assign(new MediaUpload(), { id: UPLOAD_ID, ownerUserId: USER_ID, storageKey: `media/${USER_ID}/x`, mediaType: PostMediaType.IMAGE,
    mimeType: 'image/jpeg', expectedSizeBytes: 100, actualSizeBytes: null, status: MediaUploadStatus.PENDING,
    expiresAt: new Date(Date.now() + 60_000), completedAt: null, attachedAt: null, ...overrides });
}
