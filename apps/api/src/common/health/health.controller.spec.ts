import { HealthController } from './health.controller';
import { DataSource } from 'typeorm';

describe('HealthController', () => {
  const query = jest.fn();
  const controller = new HealthController({ query } as unknown as DataSource);

  beforeEach(() => query.mockReset());

  it('reports an ok status', () => {
    expect(controller.check()).toEqual({ status: 'ok' });
    expect(controller.live()).toEqual({ status: 'ok' });
  });

  it('reports database readiness', async () => {
    query.mockResolvedValue([{ '?column?': 1 }]);
    await expect(controller.ready()).resolves.toEqual({
      status: 'ok',
      checks: { database: 'up' },
    });
    expect(query).toHaveBeenCalledWith('SELECT 1');
  });

  it('reports unavailable when the database query fails', async () => {
    query.mockRejectedValue(new Error('connection failed'));
    await expect(controller.ready()).rejects.toMatchObject({ status: 503 });
  });
});
