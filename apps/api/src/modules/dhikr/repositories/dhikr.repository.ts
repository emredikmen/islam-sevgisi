import { DhikrKind, DhikrStatus } from '@islam-sevgisi/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, DeepPartial, EntityManager, Repository } from 'typeorm';
import { Dhikr } from '../entities/dhikr.entities';

export interface DhikrRow {
  id: string; kind: DhikrKind; ownerUserId: string | null; title: string; arabicText: string | null; transliteration: string | null; meaning: string | null;
  targetCount: number | null; currentCount: string; lifetimeCount: string; lastCountedAt: Date | null;
  sourceCode: string | null; sourceName: string | null; sourceType: string | null; sourceReference: string | null; sourceUrl: string | null; attributionText: string | null;
}
export interface DhikrStateRow { dhikrId: string; targetCount: number | null; currentCount: string; lifetimeCount: string; lastCountedAt: Date | null; }
export class DhikrOperationConflictError extends Error {}
export class DhikrCounterOverflowError extends Error {}

@Injectable()
export class DhikrRepository {
  constructor(@InjectRepository(Dhikr) private readonly dhikrs: Repository<Dhikr>, private readonly dataSource: DataSource) {}
  create(input: DeepPartial<Dhikr>): Dhikr { return this.dhikrs.create(input); }
  save(value: Dhikr): Promise<Dhikr> { return this.dhikrs.save(value); }
  findById(id: string): Promise<Dhikr | null> { return this.dhikrs.findOneBy({ id }); }
  listPredefined(): Promise<DhikrRow[]> { return this.listQuery(null, false); }
  listPersonalized(userId: string): Promise<DhikrRow[]> { return this.listQuery(userId, true); }
  async softDelete(dhikr: Dhikr): Promise<void> { dhikr.status = DhikrStatus.DELETED; dhikr.deletedAt = new Date(); await this.dhikrs.save(dhikr); }
  async isAccessible(userId: string, dhikrId: string): Promise<boolean> { return this.dataSource.manager.query<Array<{ exists: boolean }>>(`SELECT EXISTS(SELECT 1 FROM dhikrs WHERE id=$1 AND status='ACTIVE' AND deleted_at IS NULL AND (kind='PREDEFINED' OR (kind='CUSTOM' AND owner_user_id=$2))) AS exists`, [dhikrId, userId]).then((rows) => rows[0]?.exists ?? false); }
  findAccessible(userId: string, dhikrId: string): Promise<Dhikr | null> { return this.dhikrs.createQueryBuilder('dhikr').where('dhikr.id = :dhikrId', { dhikrId }).andWhere("dhikr.status = 'ACTIVE'").andWhere('dhikr.deleted_at IS NULL').andWhere("(dhikr.kind = 'PREDEFINED' OR (dhikr.kind = 'CUSTOM' AND dhikr.owner_user_id = :userId))", { userId }).getOne(); }

  async setGoal(userId: string, dhikrId: string, targetCount: number): Promise<DhikrStateRow> {
    await this.dataSource.query(`INSERT INTO dhikr_goals (user_id, dhikr_id, target_count) VALUES ($1,$2,$3) ON CONFLICT (user_id, dhikr_id) DO UPDATE SET target_count=EXCLUDED.target_count, updated_at=CURRENT_TIMESTAMP`, [userId, dhikrId, targetCount]);
    return this.state(this.dataSource.manager, userId, dhikrId);
  }
  async removeGoal(userId: string, dhikrId: string): Promise<void> { await this.dataSource.query('DELETE FROM dhikr_goals WHERE user_id=$1 AND dhikr_id=$2', [userId, dhikrId]); }
  async reset(userId: string, dhikrId: string): Promise<DhikrStateRow> {
    await this.dataSource.query('UPDATE dhikr_progress SET current_count=0, updated_at=CURRENT_TIMESTAMP WHERE user_id=$1 AND dhikr_id=$2', [userId, dhikrId]);
    return this.state(this.dataSource.manager, userId, dhikrId);
  }
  async count(userId: string, dhikrId: string, operationId: string, increment: number): Promise<DhikrStateRow> {
    return this.dataSource.transaction(async (manager) => {
      const access = await manager.query<Array<{ exists: boolean }>>(`SELECT EXISTS(SELECT 1 FROM dhikrs WHERE id=$1 AND status='ACTIVE' AND deleted_at IS NULL AND (kind='PREDEFINED' OR (kind='CUSTOM' AND owner_user_id=$2))) AS exists`, [dhikrId, userId]);
      if (!access[0]?.exists) throw new Error('DHIKR_NOT_FOUND');
      const inserted = await manager.query<Array<{ id: string }>>('INSERT INTO dhikr_count_operations (operation_id,user_id,dhikr_id,increment_count) VALUES ($1,$2,$3,$4) ON CONFLICT (user_id,operation_id) DO NOTHING RETURNING id', [operationId, userId, dhikrId, increment]);
      if (inserted.length === 0) {
        const prior = await manager.query<Array<{ dhikr_id: string; increment_count: number }>>('SELECT dhikr_id,increment_count FROM dhikr_count_operations WHERE user_id=$1 AND operation_id=$2', [userId, operationId]);
        if (prior[0]?.dhikr_id !== dhikrId || prior[0]?.increment_count !== increment) throw new DhikrOperationConflictError();
        return this.state(manager, userId, dhikrId);
      }
      await manager.query('INSERT INTO dhikr_progress (user_id,dhikr_id) VALUES ($1,$2) ON CONFLICT (user_id,dhikr_id) DO NOTHING', [userId, dhikrId]);
      const updated = await manager.query<Array<{ id: string }>>('UPDATE dhikr_progress SET current_count=current_count+$3::bigint,lifetime_count=lifetime_count+$3::bigint,last_counted_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE user_id=$1 AND dhikr_id=$2 AND current_count <= $4::bigint-$3::bigint AND lifetime_count <= $4::bigint-$3::bigint RETURNING id', [userId, dhikrId, increment, Number.MAX_SAFE_INTEGER]);
      if (updated.length === 0) throw new DhikrCounterOverflowError();
      return this.state(manager, userId, dhikrId);
    });
  }

  private async state(manager: EntityManager, userId: string, dhikrId: string): Promise<DhikrStateRow> {
    const rows = await manager.query<DhikrStateRow[]>(`SELECT $2::uuid AS "dhikrId",g.target_count AS "targetCount",COALESCE(p.current_count,0)::text AS "currentCount",COALESCE(p.lifetime_count,0)::text AS "lifetimeCount",p.last_counted_at AS "lastCountedAt" FROM (SELECT 1) x LEFT JOIN dhikr_goals g ON g.user_id=$1 AND g.dhikr_id=$2 LEFT JOIN dhikr_progress p ON p.user_id=$1 AND p.dhikr_id=$2`, [userId, dhikrId]);
    return rows[0];
  }
  private listQuery(userId: string | null, personalized: boolean): Promise<DhikrRow[]> {
    const params = personalized ? [userId] : [];
    return this.dataSource.query<DhikrRow[]>(`SELECT d.id,d.kind,d.owner_user_id AS "ownerUserId",d.title,d.arabic_text AS "arabicText",d.transliteration,d.meaning_tr AS meaning,${personalized ? 'g.target_count' : 'NULL::integer'} AS "targetCount",${personalized ? 'COALESCE(p.current_count,0)' : '0'}::text AS "currentCount",${personalized ? 'COALESCE(p.lifetime_count,0)' : '0'}::text AS "lifetimeCount",${personalized ? 'p.last_counted_at' : 'NULL::timestamptz'} AS "lastCountedAt",s.code AS "sourceCode",s.name AS "sourceName",s.source_type AS "sourceType",s.reference AS "sourceReference",s.source_url AS "sourceUrl",s.attribution_text AS "attributionText" FROM dhikrs d LEFT JOIN dhikr_sources s ON s.id=d.source_id ${personalized ? 'LEFT JOIN dhikr_goals g ON g.dhikr_id=d.id AND g.user_id=$1 LEFT JOIN dhikr_progress p ON p.dhikr_id=d.id AND p.user_id=$1' : ''} WHERE d.status='ACTIVE' AND d.deleted_at IS NULL AND ${personalized ? "(d.kind='PREDEFINED' OR (d.kind='CUSTOM' AND d.owner_user_id=$1))" : "d.kind='PREDEFINED'"} ORDER BY d.created_at ASC,d.id ASC`, params);
  }
}
