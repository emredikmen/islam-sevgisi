import 'reflect-metadata'; import { plainToInstance } from 'class-transformer'; import { validate } from 'class-validator';
import { CreateDhikrReminderDto, InstallationParamDto, RegisterPushDeviceDto, UpdateDhikrReminderDto } from './notification.dto';
const errors = (type: new () => object, value: object) => validate(plainToInstance(type, value));
describe('notification DTO validation', () => {
  it('accepts UUID installation and rejects non-UUID', async () => { expect(await errors(InstallationParamDto, { installationId: '10000000-0000-4000-8000-000000000001' })).toHaveLength(0); expect(await errors(InstallationParamDto, { installationId: 'device-1' })).not.toHaveLength(0); });
  it('validates platform, provider, and nonblank token', async () => { expect(await errors(RegisterPushDeviceDto, { platform: 'ANDROID', provider: 'FCM', pushToken: 'synthetic-routing-id' })).toHaveLength(0); expect(await errors(RegisterPushDeviceDto, { platform: 'OTHER', provider: 'FCM', pushToken: '' })).not.toHaveLength(0); });
  it.each(['00:00', '21:30', '23:59'])('accepts HH:mm %s', async (time) => expect(await errors(CreateDhikrReminderDto, { dhikrId: '10000000-0000-4000-8000-000000000001', time, timezone: 'Europe/Istanbul', daysOfWeek: ['MONDAY'] })).toHaveLength(0));
  it.each(['24:00', '9:00', '12:60'])('rejects invalid time %s', async (time) => expect(await errors(CreateDhikrReminderDto, { dhikrId: '10000000-0000-4000-8000-000000000001', time, timezone: 'UTC', daysOfWeek: ['MONDAY'] })).not.toHaveLength(0));
  it('rejects empty, duplicate and invalid days', async () => { const base = { dhikrId: '10000000-0000-4000-8000-000000000001', time: '10:00', timezone: 'UTC' }; expect(await errors(CreateDhikrReminderDto, { ...base, daysOfWeek: [] })).not.toHaveLength(0); expect(await errors(CreateDhikrReminderDto, { ...base, daysOfWeek: ['MONDAY', 'MONDAY'] })).not.toHaveLength(0); expect(await errors(CreateDhikrReminderDto, { ...base, daysOfWeek: ['FUNDAY'] })).not.toHaveLength(0); });
  it('allows partial reminder updates', async () => expect(await errors(UpdateDhikrReminderDto, { enabled: false })).toHaveLength(0));
});
