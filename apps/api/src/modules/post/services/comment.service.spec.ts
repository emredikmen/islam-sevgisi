import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserType } from '@islam-sevgisi/shared';
import { CommentService } from './comment.service';

const identity = { firebaseUid: 'firebase-user' } as any;
const user = { id: 'user-1', userType: UserType.REGISTERED };
const row = { id: 'comment-1', body: 'hello', authorUserId: 'user-1', username: 'user', displayName: 'User', avatarUrl: null, accountType: 'STANDARD', likeCount: '2', viewerHasLiked: true, createdAt: new Date('2026-01-01T00:00:00Z') } as any;

describe('CommentService', () => {
  const comments = { create: jest.fn(), find: jest.fn(), list: jest.fn(), like: jest.fn(), unlike: jest.fn(), softDelete: jest.fn() } as any;
  const users = { requireActiveByFirebaseUid: jest.fn() } as any;
  const reports = { reportComment: jest.fn() } as any;
  const service = new CommentService(comments, users, reports);
  beforeEach(() => jest.clearAllMocks());

  it('creates a registered comment without trusting client author fields', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.create.mockResolvedValue('comment-1'); comments.find.mockResolvedValue(row);
    await expect(service.create(identity, 'post-1', { body: ' hello ' } as any)).resolves.toMatchObject({ id: 'comment-1', body: 'hello' });
    expect(comments.create).toHaveBeenCalledWith('post-1', 'user-1', 'hello');
  });
  it('rejects guests and whitespace bodies', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType: UserType.GUEST });
    await expect(service.create(identity, 'post-1', { body: 'x' } as any)).rejects.toBeInstanceOf(ForbiddenException);
    users.requireActiveByFirebaseUid.mockResolvedValue(user);
    await expect(service.create(identity, 'post-1', { body: '   ' } as any)).rejects.toThrow('Comment body is required');
  });
  it('maps list likes, ownership and cursor pagination', async () => {
    users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.list.mockResolvedValue([row]);
    await expect(service.list(identity, 'post-1', { limit: 20 } as any)).resolves.toMatchObject({ items: [{ likeCount: 2, viewerHasLiked: true, viewerCanDelete: true }], nextCursor: null });
  });
  it('rejects malformed cursors', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); await expect(service.list(identity, 'post-1', { limit: 20, cursor: 'bad' } as any)).rejects.toThrow('Cursor is invalid'); });
  it('supports idempotent like and unlike responses', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.like.mockResolvedValue(true); comments.unlike.mockResolvedValue(true); await expect(service.like(identity, 'comment-1')).resolves.toBeUndefined(); await expect(service.unlike(identity, 'comment-1')).resolves.toBeUndefined(); });
  it('hides inaccessible comments as not found', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.like.mockResolvedValue(false); await expect(service.like(identity, 'blocked')).rejects.toBeInstanceOf(NotFoundException); });
  it('allows only the author to delete', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.find.mockResolvedValue({ ...row, authorUserId: 'other' }); await expect(service.delete(identity, 'comment-1')).rejects.toThrow('Only the author'); });
  it('reports through the generic report service', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.find.mockResolvedValue(row); await service.report(identity, 'comment-1', { reason: 'SPAM', description: 'x' } as any); expect(reports.reportComment).toHaveBeenCalled(); });
});
