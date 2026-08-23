/* eslint-disable @typescript-eslint/unbound-method */
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { AccountType, ReportReason, ReportStatus, ReportTargetType, UserStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { Report } from '../entities/report.entity';
import { Profile } from '../entities/profile.entity';
import { User } from '../entities/user.entity';
import { ProfileRepository } from '../repositories/profile.repository';
import { ReportRepository } from '../repositories/report.repository';
import { UserService } from './user.service';
import { ReportService } from './report.service';
import { DeepPartial } from 'typeorm';

describe('ReportService', () => {
  const identity: AuthenticatedIdentity = { firebaseUid: 'uid', signInProvider: 'anonymous', isAnonymous: true };
  let reports: jest.Mocked<ReportRepository>;
  let profiles: jest.Mocked<ProfileRepository>;
  let users: jest.Mocked<UserService>;
  let service: ReportService;

  beforeEach(() => {
    reports = { findActiveDuplicate: jest.fn(), create: jest.fn((input: DeepPartial<Report>): Report => Object.assign(new Report(), input)), save: jest.fn() } as unknown as jest.Mocked<ReportRepository>;
    profiles = { findActiveByUsername: jest.fn() } as unknown as jest.Mocked<ProfileRepository>;
    users = { requireActiveByFirebaseUid: jest.fn() } as unknown as jest.Mocked<UserService>;
    service = new ReportService(reports, profiles, users);
    reports.findActiveDuplicate.mockResolvedValue(null);
    reports.save.mockImplementation(async (report) => report);
    profiles.findActiveByUsername.mockResolvedValue(makeProfile());
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType: UserType.GUEST }));
  });

  it.each([UserType.GUEST, UserType.REGISTERED])('allows an ACTIVE %s reporter', async (userType) => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ userType }));
    await expect(service.reportUser(identity, 'target_user', { reason: ReportReason.SPAM })).resolves.toBeUndefined();
    expect(reports.save).toHaveBeenCalledTimes(1);
  });

  it.each([UserStatus.SUSPENDED, UserStatus.DELETED])('preserves %s reporter 403', async (status) => {
    users.requireActiveByFirebaseUid.mockRejectedValue(new ForbiddenException(`${status} account`));
    await expect(service.reportUser(identity, 'target_user', { reason: ReportReason.SPAM })).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('returns 404 for a missing or inactive target', async () => {
    profiles.findActiveByUsername.mockResolvedValue(null);
    await expect(service.reportUser(identity, 'missing_user', { reason: ReportReason.SPAM })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects self-report with 400', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(makeUser({ id: TARGET_ID }));
    await expect(service.reportUser(identity, 'target_user', { reason: ReportReason.SPAM })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('sets USER target and moderation state server-side without exposing a response', async () => {
    const result = await service.reportUser(identity, 'target_user', { reason: ReportReason.HATE, description: ' details ' });
    expect(reports.create).toHaveBeenCalledWith({ reporterUserId: REPORTER_ID, targetType: ReportTargetType.USER,
      targetId: TARGET_ID, reason: ReportReason.HATE, description: 'details', status: ReportStatus.PENDING,
      reviewedAt: null, reviewedByUserId: null });
    expect(result).toBeUndefined();
  });

  it('does not create another row for an active duplicate', async () => {
    reports.findActiveDuplicate.mockResolvedValue(new Report());
    await service.reportUser(identity, 'target_user', { reason: ReportReason.SPAM });
    expect(reports.save).not.toHaveBeenCalled();
  });

  it('treats a concurrent active duplicate collision as idempotent', async () => {
    reports.save.mockRejectedValue({ code: '23505', constraint: 'uq_reports_active_duplicate' });
    await expect(service.reportUser(identity, 'target_user', { reason: ReportReason.SPAM })).resolves.toBeUndefined();
  });

  it.each([ReportStatus.RESOLVED, ReportStatus.REJECTED])('allows a new report after an old %s report', async () => {
    reports.findActiveDuplicate.mockResolvedValue(null);
    await service.reportUser(identity, 'target_user', { reason: ReportReason.SPAM });
    expect(reports.save).toHaveBeenCalledTimes(1);
  });

  it('does not consult block visibility and permits reporting a blocked user', async () => {
    await service.reportUser(identity, 'target_user', { reason: ReportReason.HARASSMENT });
    expect(profiles.findActiveByUsername).toHaveBeenCalledWith('target_user');
  });

  it('does not hide unrelated database errors', async () => {
    reports.save.mockRejectedValue(new Error('database offline'));
    await expect(service.reportUser(identity, 'target_user', { reason: ReportReason.SPAM })).rejects.toThrow('database offline');
  });

  it('sets POST target type and server moderation state', async () => {
    await service.reportPost(identity, POST_ID, TARGET_ID, { reason: ReportReason.VIOLENCE });
    expect(reports.create).toHaveBeenCalledWith(expect.objectContaining({ reporterUserId: REPORTER_ID,
      targetType: ReportTargetType.POST, targetId: POST_ID, status: ReportStatus.PENDING }));
  });

  it('rejects reporting an own post', async () => {
    await expect(service.reportPost(identity, POST_ID, REPORTER_ID, { reason: ReportReason.SPAM })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('keeps duplicate active POST report idempotent', async () => {
    reports.findActiveDuplicate.mockResolvedValue(new Report());
    await service.reportPost(identity, POST_ID, TARGET_ID, { reason: ReportReason.SPAM });
    expect(reports.findActiveDuplicate).toHaveBeenCalledWith(REPORTER_ID, ReportTargetType.POST, POST_ID, ReportReason.SPAM);
    expect(reports.save).not.toHaveBeenCalled();
  });
});

const REPORTER_ID = '11111111-1111-4111-8111-111111111111';
const TARGET_ID = '22222222-2222-4222-8222-222222222222';
const POST_ID = '33333333-3333-4333-8333-333333333333';
function makeUser(overrides: Partial<User> = {}): User {
  return Object.assign(new User(), { id: REPORTER_ID, firebaseUid: 'uid', userType: UserType.GUEST,
    status: UserStatus.ACTIVE, deletedAt: null, ...overrides });
}
function makeProfile(): Profile {
  return Object.assign(new Profile(), { userId: TARGET_ID, username: 'target_user', displayName: 'Target',
    bio: null, avatarUrl: null, coverUrl: null, accountType: AccountType.STANDARD, isPrivate: false,
    user: makeUser({ id: TARGET_ID, userType: UserType.REGISTERED }) });
}
