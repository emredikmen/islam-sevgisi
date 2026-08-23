import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { DhikrKind, DhikrStatus, UserType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { UserService } from '../../user/services/user.service';
import { Dhikr } from '../entities/dhikr.entities';
import { DhikrOperationConflictError, DhikrRepository } from '../repositories/dhikr.repository';
import { DhikrService } from './dhikr.service';

const identity: AuthenticatedIdentity = { firebaseUid: 'firebase-uid', isAnonymous: true, signInProvider: 'anonymous' };
const user = { id: 'user-id', userType: UserType.GUEST };
const dhikrId = '10000000-0000-4000-8000-000000000001';

describe('DhikrService custom content', () => {
  it.each([UserType.GUEST, UserType.REGISTERED])('allows active %s custom creation', async (userType) => { const { service, users } = setup(); users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType } as never); await expect(service.create(identity, { title: 'Personal' })).resolves.toMatchObject({ kind: DhikrKind.CUSTOM, source: null }); });
  it('relies on active-user authorization', async () => { const { service, users } = setup(); users.requireActiveByFirebaseUid.mockRejectedValue(new ForbiddenException()); await expect(service.create(identity, { title: 'x' })).rejects.toBeInstanceOf(ForbiddenException); });
  it('sets owner, kind, source and status server-side', async () => { const { service, repository } = setup(); await service.create(identity, { title: 'Personal' }); expect(repository.create.mock.calls[0][0]).toMatchObject({ ownerUserId: 'user-id', kind: DhikrKind.CUSTOM, sourceId: null, status: DhikrStatus.ACTIVE }); });
  it('allows owner update without changing protected fields', async () => { const { service, repository } = setup(); repository.findById.mockResolvedValue(custom()); await expect(service.update(identity, dhikrId, { title: 'New' })).resolves.toMatchObject({ title: 'New', kind: DhikrKind.CUSTOM }); });
  it('hides another user custom update with 404', async () => { const { service, repository } = setup(); repository.findById.mockResolvedValue(custom({ ownerUserId: 'other' })); await expect(service.update(identity, dhikrId, { title: 'New' })).rejects.toBeInstanceOf(NotFoundException); });
  it('protects predefined modification with 403', async () => { const { service, repository } = setup(); repository.findById.mockResolvedValue(custom({ kind: DhikrKind.PREDEFINED, ownerUserId: null })); await expect(service.update(identity, dhikrId, { title: 'New' })).rejects.toBeInstanceOf(ForbiddenException); });
  it('soft deletes only an owned custom dhikr', async () => { const { service, repository } = setup(); repository.findById.mockResolvedValue(custom()); await service.delete(identity, dhikrId); expect(repository.softDelete.mock.calls).toHaveLength(1); });
  it.each([DhikrStatus.DELETED, DhikrStatus.INACTIVE])('hides %s custom content', async (status) => { const { service, repository } = setup(); repository.findById.mockResolvedValue(custom({ status })); await expect(service.delete(identity, dhikrId)).rejects.toBeInstanceOf(NotFoundException); });
});

describe('DhikrService goals and counters', () => {
  it.each([UserType.GUEST, UserType.REGISTERED])('allows active %s goals', async (userType) => { const { service, users } = setup(); users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType } as never); await expect(service.setGoal(identity, dhikrId, { targetCount: 33 })).resolves.toMatchObject({ targetCount: 33 }); });
  it('upserts a goal without resetting progress', async () => { const { service, repository } = setup(); await service.setGoal(identity, dhikrId, { targetCount: 100 }); expect(repository.setGoal.mock.calls).toEqual([['user-id', dhikrId, 100]]); expect(repository.reset.mock.calls).toHaveLength(0); });
  it('deletes a goal idempotently without deleting progress', async () => { const { service, repository } = setup(); await service.removeGoal(identity, dhikrId); expect(repository.removeGoal.mock.calls).toHaveLength(1); expect(repository.reset.mock.calls).toHaveLength(0); });
  it.each([UserType.GUEST, UserType.REGISTERED])('allows active %s counting', async (userType) => { const { service, users } = setup(); users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType } as never); await expect(service.count(identity, dhikrId, { operationId: dhikrId, increment: 1 })).resolves.toMatchObject({ currentCount: 12, lifetimeCount: 450 }); });
  it('passes offline increments and operation ID to the transactional repository', async () => { const { service, repository } = setup(); await service.count(identity, dhikrId, { operationId: dhikrId, increment: 500 }); expect(repository.count.mock.calls).toEqual([['user-id', dhikrId, dhikrId, 500]]); });
  it('maps operation ID reuse mismatch to 409', async () => { const { service, repository } = setup(); repository.count.mockRejectedValue(new DhikrOperationConflictError()); await expect(service.count(identity, dhikrId, { operationId: dhikrId, increment: 2 })).rejects.toBeInstanceOf(ConflictException); });
  it('maps inaccessible/deleted custom count to 404', async () => { const { service, repository } = setup(); repository.count.mockRejectedValue(new Error('DHIKR_NOT_FOUND')); await expect(service.count(identity, dhikrId, { operationId: dhikrId, increment: 1 })).rejects.toBeInstanceOf(NotFoundException); });
  it('calculates goal completion without auto reset', async () => { const { service, repository } = setup(); repository.count.mockResolvedValue(state({ currentCount: '34', targetCount: 33 })); await expect(service.count(identity, dhikrId, { operationId: dhikrId, increment: 1 })).resolves.toMatchObject({ currentCount: 34, isGoalCompleted: true }); expect(repository.reset.mock.calls).toHaveLength(0); });
  it('returns no goal as incomplete', async () => { const { service } = setup(); await expect(service.count(identity, dhikrId, { operationId: dhikrId, increment: 1 })).resolves.toMatchObject({ targetCount: null, isGoalCompleted: false }); });
  it.each([UserType.GUEST, UserType.REGISTERED])('allows active %s reset', async (userType) => { const { service, users } = setup(); users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType } as never); await expect(service.reset(identity, dhikrId)).resolves.toMatchObject({ currentCount: 0, lifetimeCount: 450 }); });
  it('reset preserves lifetime and last-counted semantics', async () => { const { service } = setup(); await expect(service.reset(identity, dhikrId)).resolves.toMatchObject({ currentCount: 0, lifetimeCount: 450, lastCountedAt: '2026-01-01T00:00:00.000Z' }); });
  it('hides inaccessible goals and reset with 404', async () => { const { service, repository } = setup(); repository.isAccessible.mockResolvedValue(false); await expect(service.setGoal(identity, dhikrId, { targetCount: 1 })).rejects.toBeInstanceOf(NotFoundException); await expect(service.reset(identity, dhikrId)).rejects.toBeInstanceOf(NotFoundException); });
});

describe('DhikrService lists', () => {
  it('maps predefined provenance without ownership leakage', async () => { const { service, repository } = setup(); repository.listPredefined.mockResolvedValue([row()]); const result = await service.listPredefined(identity); expect(result.items[0]).toMatchObject({ kind: DhikrKind.PREDEFINED, source: { code: 'source-code', sourceType: 'BOOK', attributionText: 'Attribution' } }); expect(result.items[0]).not.toHaveProperty('ownerUserId'); });
  it('returns an empty predefined list without seeds', async () => { const { service } = setup(); await expect(service.listPredefined(identity)).resolves.toEqual({ items: [] }); });
  it('loads personalized state through one repository call', async () => { const { service, repository } = setup(); repository.listPersonalized.mockResolvedValue([row({ kind: DhikrKind.CUSTOM, sourceCode: null })]); await service.listPersonalized(identity); expect(repository.listPersonalized.mock.calls).toEqual([['user-id']]); });
  it('maps custom source to null', async () => { const { service, repository } = setup(); repository.listPersonalized.mockResolvedValue([row({ kind: DhikrKind.CUSTOM, sourceCode: null })]); const result = await service.listPersonalized(identity); expect(result.items[0].source).toBeNull(); });
  it('maps personalized goal/progress completion', async () => { const { service, repository } = setup(); repository.listPersonalized.mockResolvedValue([row({ targetCount: 10, currentCount: '10', lifetimeCount: '40' })]); const result = await service.listPersonalized(identity); expect(result.items[0]).toMatchObject({ targetCount: 10, currentCount: 10, lifetimeCount: 40, isGoalCompleted: true }); });
  it('rejects unsafe BIGINT serialization', async () => { const { service, repository } = setup(); repository.listPersonalized.mockResolvedValue([row({ lifetimeCount: '9007199254740992' })]); await expect(service.listPersonalized(identity)).rejects.toBeInstanceOf(ConflictException); });
});

function setup() {
  const create = jest.fn((value: Partial<Dhikr>): Dhikr => custom(value)); const save = jest.fn(async (value: Dhikr): Promise<Dhikr> => value);
  const repository = { create, save, findById: jest.fn(), listPredefined: jest.fn().mockResolvedValue([]), listPersonalized: jest.fn().mockResolvedValue([]), softDelete: jest.fn().mockResolvedValue(undefined), isAccessible: jest.fn().mockResolvedValue(true), setGoal: jest.fn().mockResolvedValue(state({ targetCount: 33 })), removeGoal: jest.fn().mockResolvedValue(undefined), reset: jest.fn().mockResolvedValue(state({ currentCount: '0' })), count: jest.fn().mockResolvedValue(state()) } as unknown as jest.Mocked<DhikrRepository>;
  const users = { requireActiveByFirebaseUid: jest.fn().mockResolvedValue(user) } as unknown as jest.Mocked<UserService>;
  return { service: new DhikrService(repository, users), repository, users };
}
function custom(overrides: Partial<Dhikr> = {}): Dhikr { return Object.assign(new Dhikr(), { id: dhikrId, kind: DhikrKind.CUSTOM, ownerUserId: 'user-id', sourceId: null, title: 'Personal', arabicText: null, transliteration: null, meaning: null, status: DhikrStatus.ACTIVE, deletedAt: null, ...overrides }); }
function state(overrides: Record<string, unknown> = {}) { return { dhikrId, targetCount: null, currentCount: '12', lifetimeCount: '450', lastCountedAt: new Date('2026-01-01T00:00:00.000Z'), ...overrides }; }
function row(overrides: Record<string, unknown> = {}) { return { id: dhikrId, kind: DhikrKind.PREDEFINED, ownerUserId: null, title: 'Synthetic', arabicText: null, transliteration: null, meaning: null, targetCount: null, currentCount: '0', lifetimeCount: '0', lastCountedAt: null, sourceCode: 'source-code', sourceName: 'Synthetic source', sourceType: 'BOOK', sourceReference: 'ref', sourceUrl: 'https://example.test', attributionText: 'Attribution', ...overrides } as never; }
