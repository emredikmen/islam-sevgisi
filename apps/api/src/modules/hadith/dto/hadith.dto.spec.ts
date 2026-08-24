import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CollectionCodeParamDto, HadithListQueryDto, HadithReferenceParamDto } from './hadith.dto';

describe('Hadith DTO validation', () => {
  it.each(['sahih-muslim', 'collection-2'])('accepts route-safe collection code %s', async (collectionCode) => expect(await validate(plainToInstance(CollectionCodeParamDto, { collectionCode }))).toHaveLength(0));
  it.each(['Sahih', 'bad code', '../bad'])('rejects invalid collection code %s', async (collectionCode) => expect(await validate(plainToInstance(CollectionCodeParamDto, { collectionCode }))).not.toHaveLength(0));
  it.each(['591', '597a', '2a'])('accepts stable reference key %s', async (referenceKey) => expect(await validate(plainToInstance(HadithReferenceParamDto, { collectionCode: 'fixture', referenceKey }))).toHaveLength(0));
  it('defaults limit to 20 and caps it at 50', async () => { const valid = plainToInstance(HadithListQueryDto, {}); expect(valid.limit).toBe(20); expect(await validate(plainToInstance(HadithListQueryDto, { limit: 51 }))).not.toHaveLength(0); });
});
