import { ReportReason } from '@islam-sevgisi/shared';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateUserReportDto } from './create-user-report.dto';

describe('CreateUserReportDto', () => {
  it('rejects an invalid reason', async () => {
    const errors = await validate(plainToInstance(CreateUserReportDto, { reason: 'INVALID' }));
    expect(errors).not.toHaveLength(0);
  });

  it('rejects descriptions longer than 1000 characters', async () => {
    const errors = await validate(plainToInstance(CreateUserReportDto, { reason: ReportReason.OTHER, description: 'x'.repeat(1001) }));
    expect(errors).not.toHaveLength(0);
  });

  it('normalizes an empty description to null', () => {
    const input = plainToInstance(CreateUserReportDto, { reason: ReportReason.SPAM, description: '   ' });
    expect(input.description).toBeNull();
  });

  it('rejects client attempts to inject moderation and ownership fields', async () => {
    const input = plainToInstance(CreateUserReportDto, { reason: ReportReason.SPAM, status: 'RESOLVED', reporterUserId: 'spoofed' });
    const errors = await validate(input, { whitelist: true, forbidNonWhitelisted: true });
    expect(errors.map((error) => error.property)).toEqual(expect.arrayContaining(['status', 'reporterUserId']));
  });
});
