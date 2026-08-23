import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { QuranBookmarkQueryDto, QuranLocationDto, QuranSurahParamDto, TranslationQueryDto, UpdateQuranProgressDto } from './quran.dto';

describe('Quran DTO validation', () => {
  it.each([
    [QuranSurahParamDto, { surahNumber: 1 }, true],
    [QuranSurahParamDto, { surahNumber: 114 }, true],
    [QuranSurahParamDto, { surahNumber: 0 }, false],
    [QuranSurahParamDto, { surahNumber: 115 }, false],
    [QuranSurahParamDto, { surahNumber: 'x' }, false],
    [QuranLocationDto, { surahNumber: 2, ayahNumber: 255 }, true],
    [QuranLocationDto, { surahNumber: 2, ayahNumber: 0 }, false],
    [QuranLocationDto, { surahNumber: 2, ayahNumber: 1.5 }, false],
    [UpdateQuranProgressDto, { surahNumber: 2, ayahNumber: 255 }, true],
    [TranslationQueryDto, {}, true],
    [TranslationQueryDto, { translation: 'tr.diyanet-1' }, true],
    [TranslationQueryDto, { translation: '../unsafe' }, false],
    [TranslationQueryDto, { translation: '' }, false],
    [QuranBookmarkQueryDto, {}, true],
    [QuranBookmarkQueryDto, { limit: 1 }, true],
    [QuranBookmarkQueryDto, { limit: 50 }, true],
    [QuranBookmarkQueryDto, { limit: 0 }, false],
    [QuranBookmarkQueryDto, { limit: 51 }, false],
    [QuranBookmarkQueryDto, { limit: 2.5 }, false],
  ])('%p validates %j as valid=%s', async (type, input, valid) => {
    const errors = await validate(plainToInstance(type as new () => object, input));
    expect(errors.length === 0).toBe(valid);
  });
});
