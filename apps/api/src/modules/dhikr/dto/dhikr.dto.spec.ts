import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CountDhikrDto, CreateCustomDhikrDto, SetDhikrGoalDto } from './dhikr.dto';

describe('Dhikr DTO validation', () => {
  it('trims a custom title and optional fields', async () => { const dto = plainToInstance(CreateCustomDhikrDto, { title: '  Personal  ', arabicText: '  text  ', transliteration: '  ', meaning: '' }); expect(await validate(dto)).toHaveLength(0); expect(dto).toMatchObject({ title: 'Personal', arabicText: 'text', transliteration: null, meaning: null }); });
  it('allows title-only custom dhikr', async () => expect(await validate(plainToInstance(CreateCustomDhikrDto, { title: 'Personal' }))).toHaveLength(0));
  it.each(['', '   '])('rejects blank title %p', async (title) => expect(await validate(plainToInstance(CreateCustomDhikrDto, { title }))).not.toHaveLength(0));
  it('rejects title over 100 characters', async () => expect(await validate(plainToInstance(CreateCustomDhikrDto, { title: 'x'.repeat(101) }))).not.toHaveLength(0));
  it('rejects optional fields over their limits', async () => expect(await validate(plainToInstance(CreateCustomDhikrDto, { title: 'x', meaning: 'x'.repeat(1001) }))).not.toHaveLength(0));
  it.each([0, 1_000_001])('rejects target %s', async (targetCount) => expect(await validate(plainToInstance(SetDhikrGoalDto, { targetCount }))).not.toHaveLength(0));
  it.each([0, 10_001])('rejects increment %s', async (increment) => expect(await validate(plainToInstance(CountDhikrDto, { operationId: '10000000-0000-4000-8000-000000000001', increment }))).not.toHaveLength(0));
  it('accepts offline batch increments', async () => expect(await validate(plainToInstance(CountDhikrDto, { operationId: '10000000-0000-4000-8000-000000000001', increment: 500 }))).toHaveLength(0));
  it('rejects a non-UUID operation ID', async () => expect(await validate(plainToInstance(CountDhikrDto, { operationId: 'retry', increment: 1 }))).not.toHaveLength(0));
});
