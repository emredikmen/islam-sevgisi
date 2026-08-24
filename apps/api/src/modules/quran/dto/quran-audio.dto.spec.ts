import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { QuranAudioQueryDto } from './quran-audio.dto';
describe('QuranAudioQueryDto', () => { it('accepts a stable reciter code', async () => expect(await validate(plainToInstance(QuranAudioQueryDto, { reciter: 'fixture-reciter' }))).toHaveLength(0)); it.each(['Fixture', 'bad code', '../bad'])('rejects invalid reciter code %s', async (reciter) => expect(await validate(plainToInstance(QuranAudioQueryDto, { reciter }))).not.toHaveLength(0)); });
