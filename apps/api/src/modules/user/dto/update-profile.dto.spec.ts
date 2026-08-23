import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { UpdateProfileDto } from './update-profile.dto';

describe('UpdateProfileDto validation', () => {
  const pipe = new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true });

  it('normalizes a valid username and trims displayName and bio', async () => {
    const result = await transform({
      username: ' Emre_35 ',
      displayName: ' Emre Dikmen ',
      bio: ' Merhaba ',
    });

    expect(result).toEqual({
      username: 'emre_35',
      displayName: 'Emre Dikmen',
      bio: 'Merhaba',
    });
  });

  it.each(['ab', 'contains-dash', '@username', 'türkçe', 'a'.repeat(31)])(
    'rejects invalid username %s',
    async (username) => {
      await expect(transform({ username, displayName: 'Valid' })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    },
  );

  it.each(['', ' '.repeat(3), 'a'.repeat(51)])('rejects invalid displayName', async (displayName) => {
    await expect(
      transform({ username: 'valid_name', displayName }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects a bio longer than 300 characters', async () => {
    await expect(
      transform({ username: 'valid_name', displayName: 'Valid', bio: 'a'.repeat(301) }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each(['userId', 'accountType'])('rejects mass-assignment field %s', async (field) => {
    await expect(
      transform({ username: 'valid_name', displayName: 'Valid', [field]: 'forbidden' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  async function transform(value: Record<string, unknown>): Promise<UpdateProfileDto> {
    const result = await pipe.transform(value, {
      type: 'body',
      metatype: UpdateProfileDto,
    }) as unknown;
    if (!(result instanceof UpdateProfileDto)) {
      throw new TypeError('ValidationPipe did not return UpdateProfileDto');
    }
    return result;
  }
});
