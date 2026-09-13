import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ReportStatus, ReportTargetType } from '@islam-sevgisi/shared';
import { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { isUniqueConstraintViolation } from '../database-error.util';
import { CreateUserReportDto } from '../dto/create-user-report.dto';
import { ProfileRepository } from '../repositories/profile.repository';
import { ReportRepository } from '../repositories/report.repository';
import { UserService } from './user.service';

const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;

@Injectable()
export class ReportService {
  constructor(
    private readonly reports: ReportRepository,
    private readonly profiles: ProfileRepository,
    private readonly users: UserService,
  ) {}

  async reportUser(identity: AuthenticatedIdentity, username: string, input: CreateUserReportDto): Promise<void> {
    const normalized = username.trim().toLowerCase();
    if (!USERNAME_PATTERN.test(normalized)) throw new BadRequestException('Username is invalid');
    const [reporter, target] = await Promise.all([
      this.users.requireActiveByFirebaseUid(identity.firebaseUid),
      this.profiles.findActiveByUsername(normalized),
    ]);
    if (!target) throw new NotFoundException('Public profile not found');
    if (reporter.id === target.userId) throw new BadRequestException('Users cannot report themselves');
    await this.submit(reporter.id, ReportTargetType.USER, target.userId, input);
  }

  async reportPost(identity: AuthenticatedIdentity, postId: string, authorUserId: string, input: CreateUserReportDto): Promise<void> {
    const reporter = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    if (reporter.id === authorUserId) throw new BadRequestException('Users cannot report their own posts');
    await this.submit(reporter.id, ReportTargetType.POST, postId, input);
  }

  async reportComment(identity: AuthenticatedIdentity, commentId: string, authorUserId: string, input: CreateUserReportDto): Promise<void> {
    const reporter = await this.users.requireActiveByFirebaseUid(identity.firebaseUid);
    if (reporter.id === authorUserId) throw new BadRequestException('Users cannot report their own comments');
    await this.submit(reporter.id, ReportTargetType.COMMENT, commentId, input);
  }

  private async submit(reporterUserId: string, targetType: ReportTargetType, targetId: string, input: CreateUserReportDto): Promise<void> {
    if (await this.reports.findActiveDuplicate(reporterUserId, targetType, targetId, input.reason)) return;
    const report = this.reports.create({
      reporterUserId,
      targetType,
      targetId,
      reason: input.reason,
      description: input.description?.trim() || null,
      status: ReportStatus.PENDING,
      reviewedAt: null,
      reviewedByUserId: null,
    });
    try {
      await this.reports.save(report);
    } catch (error: unknown) {
      if (!isUniqueConstraintViolation(error, ['uq_reports_active_duplicate'])) throw error;
    }
  }
}
