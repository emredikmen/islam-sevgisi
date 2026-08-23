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
  it('accepts media-only post input', async () => {
    expect(await validate(plainToInstance(CreatePostDto, { mediaUploadIds: ['11111111-1111-4111-8111-111111111111'] }))).toHaveLength(0);
  });
  it('normalizes blank content when media is present', async () => {
    const input = plainToInstance(CreatePostDto, { content: '  ', mediaUploadIds: ['11111111-1111-4111-8111-111111111111'] });
    expect(await validate(input)).toHaveLength(0); expect(input.content).toBeUndefined();
  });
  it('rejects more than four media uploads', async () => {
    const ids = Array.from({ length: 5 }, (_, index) => `11111111-1111-4111-8111-${String(index).padStart(12, '0')}`);
    expect(await validate(plainToInstance(CreatePostDto, { mediaUploadIds: ids }))).not.toHaveLength(0);
  });
  it('rejects duplicate and malformed media upload ids', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    expect(await validate(plainToInstance(CreatePostDto, { mediaUploadIds: [id, id, 'bad'] }))).not.toHaveLength(0);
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
