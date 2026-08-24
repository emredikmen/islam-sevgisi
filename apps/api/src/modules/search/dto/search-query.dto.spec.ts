import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { SearchType } from '../search.types';
import { SearchQueryDto } from './search-query.dto';

const parse = async (value: object) => { const dto = plainToInstance(SearchQueryDto, value); return { dto, errors: await validate(dto) }; };
describe('SearchQueryDto', () => {
  it.each([{}, { q: '' }, { q: '   ' }, { q: 'a' }])('rejects missing, blank, or short q %#', async (value) => expect((await parse(value)).errors).not.toHaveLength(0));
  it('accepts exactly 100 characters and rejects 101', async () => { expect((await parse({ q: 'a'.repeat(100) })).errors).toHaveLength(0); expect((await parse({ q: 'a'.repeat(101) })).errors).not.toHaveLength(0); });
  it('trims and collapses whitespace', async () => expect((await parse({ q: '  alpha   beta  ' })).dto.q).toBe('alpha beta'));
  it('defaults all sections and limit five', async () => { const { dto, errors } = await parse({ q: 'ab' }); expect(errors).toHaveLength(0); expect(dto.types).toEqual(Object.values(SearchType)); expect(dto.limitPerType).toBe(5); });
  it('parses selected comma-separated types', async () => { const { dto, errors } = await parse({ q: 'ab', types: 'users,QURAN' }); expect(errors).toHaveLength(0); expect(dto.types).toEqual([SearchType.USERS, SearchType.QURAN]); });
  it('rejects unknown and duplicate types', async () => { expect((await parse({ q: 'ab', types: 'UNKNOWN' })).errors).not.toHaveLength(0); expect((await parse({ q: 'ab', types: 'USERS,USERS' })).errors).not.toHaveLength(0); });
  it.each([1, 20])('accepts boundary limit %s', async (limit) => expect((await parse({ q: 'ab', limitPerType: limit })).errors).toHaveLength(0));
  it.each([0, 21])('rejects out-of-range limit %s', async (limit) => expect((await parse({ q: 'ab', limitPerType: limit })).errors).not.toHaveLength(0));
});
