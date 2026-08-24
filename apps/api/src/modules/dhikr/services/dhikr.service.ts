import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DhikrKind, DhikrStatus } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { UserService } from '../../user/services/user.service';
import { CountDhikrDto, CreateCustomDhikrDto, SetDhikrGoalDto, UpdateCustomDhikrDto } from '../dto/dhikr.dto';
import { Dhikr } from '../entities/dhikr.entities';
import { DhikrCounterOverflowError, DhikrOperationConflictError, DhikrRepository, DhikrRow, DhikrStateRow } from '../repositories/dhikr.repository';

@Injectable()
export class DhikrService {
  constructor(private readonly repository: DhikrRepository, private readonly users: UserService) {}
  async listPredefined(identity: AuthenticatedIdentity) { await this.activeUser(identity); return { items: (await this.repository.listPredefined()).map((row) => this.mapItem(row)) }; }
  async listPersonalized(identity: AuthenticatedIdentity) { const user = await this.activeUser(identity); return { items: (await this.repository.listPersonalized(user.id)).map((row) => this.mapItem(row)) }; }
  async create(identity: AuthenticatedIdentity, dto: CreateCustomDhikrDto) {
    const user = await this.activeUser(identity); const dhikr = this.repository.create({ kind: DhikrKind.CUSTOM, ownerUserId: user.id, sourceId: null, title: dto.title, arabicText: dto.arabicText ?? null, transliteration: dto.transliteration ?? null, meaning: dto.meaning ?? null, status: DhikrStatus.ACTIVE, deletedAt: null });
    return this.mapCustom(await this.repository.save(dhikr));
  }
  async update(identity: AuthenticatedIdentity, id: string, dto: UpdateCustomDhikrDto) {
    const user = await this.activeUser(identity); const dhikr = await this.requireOwnedCustom(id, user.id);
    if (dto.title !== undefined) dhikr.title = dto.title; if (dto.arabicText !== undefined) dhikr.arabicText = dto.arabicText; if (dto.transliteration !== undefined) dhikr.transliteration = dto.transliteration; if (dto.meaning !== undefined) dhikr.meaning = dto.meaning;
    return this.mapCustom(await this.repository.save(dhikr));
  }
  async delete(identity: AuthenticatedIdentity, id: string): Promise<void> { const user = await this.activeUser(identity); await this.repository.softDelete(await this.requireOwnedCustom(id, user.id)); }
  async setGoal(identity: AuthenticatedIdentity, id: string, dto: SetDhikrGoalDto) { const user = await this.activeUser(identity); await this.requireAccessible(user.id, id); return this.mapState(await this.repository.setGoal(user.id, id, dto.targetCount)); }
  async removeGoal(identity: AuthenticatedIdentity, id: string): Promise<void> { const user = await this.activeUser(identity); await this.requireAccessible(user.id, id); await this.repository.removeGoal(user.id, id); }
  async reset(identity: AuthenticatedIdentity, id: string) { const user = await this.activeUser(identity); await this.requireAccessible(user.id, id); return this.mapState(await this.repository.reset(user.id, id)); }
  async count(identity: AuthenticatedIdentity, id: string, dto: CountDhikrDto) {
    const user = await this.activeUser(identity);
    try { return this.mapState(await this.repository.count(user.id, id, dto.operationId, dto.increment)); }
    catch (error: unknown) {
      if (error instanceof DhikrOperationConflictError) throw new ConflictException('Operation ID was already used with a different count payload');
      if (error instanceof DhikrCounterOverflowError) throw new ConflictException('Dhikr counter reached its supported maximum');
      if (error instanceof Error && error.message === 'DHIKR_NOT_FOUND') throw new NotFoundException('Dhikr not found');
      throw error;
    }
  }
  async requireAccessibleForUser(userId: string, id: string): Promise<Dhikr> { const dhikr = await this.repository.findAccessible(userId, id); if (!dhikr) throw new NotFoundException('Dhikr not found'); return dhikr; }
  private activeUser(identity: AuthenticatedIdentity) { return this.users.requireActiveByFirebaseUid(identity.firebaseUid); }
  private async requireAccessible(userId: string, id: string): Promise<void> { if (!await this.repository.isAccessible(userId, id)) throw new NotFoundException('Dhikr not found'); }
  private async requireOwnedCustom(id: string, userId: string): Promise<Dhikr> {
    const dhikr = await this.repository.findById(id); if (!dhikr || dhikr.status !== DhikrStatus.ACTIVE || dhikr.deletedAt !== null) throw new NotFoundException('Dhikr not found');
    if (dhikr.kind === DhikrKind.PREDEFINED) throw new ForbiddenException('Predefined dhikr content is protected');
    if (dhikr.ownerUserId !== userId) throw new NotFoundException('Dhikr not found'); return dhikr;
  }
  private mapCustom(dhikr: Dhikr) { return { id: dhikr.id, kind: dhikr.kind, title: dhikr.title, arabicText: dhikr.arabicText, transliteration: dhikr.transliteration, meaning: dhikr.meaning, targetCount: null, currentCount: 0, lifetimeCount: 0, isGoalCompleted: false, lastCountedAt: null, source: null }; }
  private mapItem(row: DhikrRow) { const targetCount = row.targetCount; const currentCount = this.safeCount(row.currentCount); return { id: row.id, kind: row.kind, title: row.title, arabicText: row.arabicText, transliteration: row.transliteration, meaning: row.meaning, targetCount, currentCount, lifetimeCount: this.safeCount(row.lifetimeCount), isGoalCompleted: targetCount !== null && currentCount >= targetCount, lastCountedAt: row.lastCountedAt?.toISOString() ?? null, source: row.sourceCode ? { code: row.sourceCode, name: row.sourceName, sourceType: row.sourceType, reference: row.sourceReference, sourceUrl: row.sourceUrl, attributionText: row.attributionText } : null }; }
  private mapState(row: DhikrStateRow) { const currentCount = this.safeCount(row.currentCount); return { dhikrId: row.dhikrId, currentCount, lifetimeCount: this.safeCount(row.lifetimeCount), targetCount: row.targetCount, isGoalCompleted: row.targetCount !== null && currentCount >= row.targetCount, lastCountedAt: row.lastCountedAt?.toISOString() ?? null }; }
  private safeCount(value: string): number { const parsed = BigInt(value); if (parsed > BigInt(Number.MAX_SAFE_INTEGER)) throw new ConflictException('Dhikr counter exceeds the supported response range'); return Number(parsed); }
}
