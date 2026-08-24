import { Controller, Get, ServiceUnavailableException, VERSION_NEUTRAL, Version } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { DataSource } from 'typeorm';

@ApiTags('health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}
  @Get()
  @Version(VERSION_NEUTRAL)
  @ApiOkResponse({ schema: { example: { status: 'ok' } } })
  check(): { status: string } {
    return { status: 'ok' };
  }

  @Get('live')
  @Version(VERSION_NEUTRAL)
  @ApiOkResponse({ schema: { example: { status: 'ok' } } })
  live(): { status: string } {
    return { status: 'ok' };
  }

  @Get('ready')
  @Version(VERSION_NEUTRAL)
  @ApiOkResponse({ schema: { example: { status: 'ok', checks: { database: 'up' } } } })
  async ready(): Promise<{ status: string; checks: { database: string } }> {
    let timeout: NodeJS.Timeout | undefined;
    try {
      await Promise.race([
        this.dataSource.query('SELECT 1'),
        new Promise((_, reject) => {
          timeout = setTimeout(() => reject(new Error('timeout')), 2_000);
        }),
      ]);
      return { status: 'ok', checks: { database: 'up' } };
    } catch {
      throw new ServiceUnavailableException({
        status: 'unavailable',
        checks: { database: 'down' },
      });
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }
}
