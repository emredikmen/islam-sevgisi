import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { ReportReason, UserStatus, UserType } from '@islam-sevgisi/shared';
import type { AuthenticatedIdentity } from '../../auth/models/authenticated-identity';
import { User } from '../../user/entities/user.entity';
import { ReportService } from '../../user/services/report.service';
import { UserService } from '../../user/services/user.service';
import { CommentListQueryDto, CreateCommentDto } from '../dto/comment.dto';
import { CommentRepository, CommentRow } from '../repositories/comment.repository';
import { CommentService } from './comment.service';

const identity: AuthenticatedIdentity = { firebaseUid: 'firebase-user', signInProvider: 'password', isAnonymous: false };
const user = { id: 'user-1', firebaseUid: 'firebase-user', userType: UserType.REGISTERED, status: UserStatus.ACTIVE } as User;
const row: CommentRow = { id: 'comment-1', postId: 'post-1', body: 'hello', authorUserId: 'user-1', username: 'user', displayName: 'User', avatarUrl: null, accountType: 'STANDARD', likeCount: '2', viewerHasLiked: true, createdAt: new Date('2026-01-01T00:00:00Z') };

type CommentMocks = Pick<CommentRepository, 'create' | 'find' | 'list' | 'like' | 'unlike' | 'softDelete'>;
type UserMocks = Pick<UserService, 'requireActiveByFirebaseUid'>;
type ReportMocks = Pick<ReportService, 'reportComment'>;
const createCommentMocks = (): jest.Mocked<CommentMocks> => ({ create: jest.fn(), find: jest.fn(), list: jest.fn(), like: jest.fn(), unlike: jest.fn(), softDelete: jest.fn() });
const createUserMocks = (): jest.Mocked<UserMocks> => ({ requireActiveByFirebaseUid: jest.fn() });
const createReportMocks = (): jest.Mocked<ReportMocks> => ({ reportComment: jest.fn() });

describe('CommentService', () => {
  const comments = createCommentMocks(); const users = createUserMocks(); const reports = createReportMocks();
  const service = new CommentService(comments as unknown as CommentRepository, users as unknown as UserService, reports as unknown as ReportService);
  const input = (body: string): CreateCommentDto => ({ body }); const query = (cursor?: string): CommentListQueryDto => ({ limit: 20, ...(cursor ? { cursor } : {}) });
  beforeEach(() => jest.clearAllMocks());
  it('creates a registered comment without trusting client author fields', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.create.mockResolvedValue('comment-1'); comments.find.mockResolvedValue(row); await expect(service.create(identity, 'post-1', input(' hello '))).resolves.toMatchObject({ id: 'comment-1', body: 'hello' }); expect(comments.create).toHaveBeenCalledWith('post-1', 'user-1', 'hello'); });
  it('rejects guests and whitespace bodies', async () => { users.requireActiveByFirebaseUid.mockResolvedValue({ ...user, userType: UserType.GUEST }); await expect(service.create(identity, 'post-1', input('x'))).rejects.toBeInstanceOf(ForbiddenException); users.requireActiveByFirebaseUid.mockResolvedValue(user); await expect(service.create(identity, 'post-1', input('   '))).rejects.toThrow('Comment body is required'); });
  it('maps list likes, ownership and cursor pagination', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.list.mockResolvedValue([row]); await expect(service.list(identity, 'post-1', query())).resolves.toMatchObject({ items: [{ likeCount: 2, viewerHasLiked: true, viewerCanDelete: true }], nextCursor: null }); });
  it('rejects malformed cursors', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); await expect(service.list(identity, 'post-1', query('bad'))).rejects.toThrow('Cursor is invalid'); });
  it('supports idempotent like and unlike responses', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.like.mockResolvedValue(true); comments.unlike.mockResolvedValue(true); await expect(service.like(identity, 'comment-1')).resolves.toBeUndefined(); await expect(service.unlike(identity, 'comment-1')).resolves.toBeUndefined(); });
  it('hides inaccessible comments as not found', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.like.mockResolvedValue(false); await expect(service.like(identity, 'blocked')).rejects.toBeInstanceOf(NotFoundException); });
  it('allows only the author to delete', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.find.mockResolvedValue({ ...row, authorUserId: 'other' }); await expect(service.delete(identity, 'comment-1')).rejects.toThrow('Only the author'); });
  it('reports through the generic report service', async () => { users.requireActiveByFirebaseUid.mockResolvedValue(user); comments.find.mockResolvedValue(row); await service.report(identity, 'comment-1', { reason: ReportReason.SPAM, description: 'x' }); expect(reports.reportComment).toHaveBeenCalled(); });
});
