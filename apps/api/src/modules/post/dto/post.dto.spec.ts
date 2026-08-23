import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreatePostDto } from './create-post.dto';
import { PostListQueryDto } from './post-list-query.dto';

describe('post DTO validation', () => {
  it('trims valid UTF-8 content while preserving internal line endings', async () => {
    const input = plainToInstance(CreatePostDto, { content: '  Selâm\nDünya  ' });
    expect(await validate(input)).toHaveLength(0); expect(input.content).toBe('Selâm\nDünya');
  });
  it.each(['', '   '])('rejects blank content %p', async (content) => {
    expect(await validate(plainToInstance(CreatePostDto, { content }))).not.toHaveLength(0);
  });
  it('rejects content longer than 3000 characters', async () => {
    expect(await validate(plainToInstance(CreatePostDto, { content: 'x'.repeat(3001) }))).not.toHaveLength(0);
  });
  it.each([0, 51, 1.5])('rejects invalid pagination limit %s', async (limit) => {
    expect(await validate(plainToInstance(PostListQueryDto, { limit }))).not.toHaveLength(0);
  });
  it('defaults pagination limit to 20', () => { expect(plainToInstance(PostListQueryDto, {}).limit).toBe(20); });
  it('accepts maximum pagination limit 50', async () => { expect(await validate(plainToInstance(PostListQueryDto, { limit: 50 }))).toHaveLength(0); });
  it('rejects mass-assignment post fields', async () => {
    const input = plainToInstance(CreatePostDto, { content: 'valid', authorUserId: 'spoof', status: 'ACTIVE', likeCount: 99 });
    const errors = await validate(input, { whitelist: true, forbidNonWhitelisted: true });
    expect(errors.map((error) => error.property)).toEqual(expect.arrayContaining(['authorUserId', 'status', 'likeCount']));
  });
});
