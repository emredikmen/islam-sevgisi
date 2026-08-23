import { ReportReason, ReportStatus, ReportTargetType } from '@islam-sevgisi/shared';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, In, Repository } from 'typeorm';
import { Report } from '../entities/report.entity';

@Injectable()
export class ReportRepository {
  constructor(@InjectRepository(Report) private readonly repository: Repository<Report>) {}
  findActiveDuplicate(reporterUserId: string, targetType: ReportTargetType, targetId: string, reason: ReportReason): Promise<Report | null> {
    return this.repository.findOneBy({
      reporterUserId, targetId, targetType, reason,
      status: In([ReportStatus.PENDING, ReportStatus.IN_REVIEW]),
    });
  }
  create(input: DeepPartial<Report>): Report { return this.repository.create(input); }
  save(report: Report): Promise<Report> { return this.repository.save(report); }
}
