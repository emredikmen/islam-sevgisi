import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { CommentPanel } from './comment-panel';
import { socialApi } from '@/social/social-api';
import type { CommentViewModel } from '@/social/types';

vi.mock('@/auth/auth-provider', () => ({ useAuth: () => ({ firebaseUser: { uid: 'u1' }, applicationUser: { profile: { username: 'me' } } }) }));
vi.mock('@/auth/auth-gate', () => ({ useRegisteredAction: () => (fn: () => Promise<void>) => fn() }));
vi.mock('@/social/social-api', () => ({ socialApi: { comments: vi.fn(), createComment: vi.fn(), likeComment: vi.fn(), unlikeComment: vi.fn(), deleteComment: vi.fn(), reportComment: vi.fn() } }));

const item: CommentViewModel = { id: 'c1', body: '<script>alert(1)</script>', author: { username: 'other', displayName: 'Other', avatarUrl: null, accountType: 'STANDARD' }, likeCount: 1, viewerHasLiked: false, viewerCanDelete: false, createdAt: '2026-01-01T00:00:00Z' };
describe('CommentPanel', () => {
  beforeEach(() => { vi.clearAllMocks(); vi.mocked(socialApi.comments).mockResolvedValue({ items: [item], nextCursor: null }); });
  it('loads comments and renders bodies as plain text', async () => { render(<CommentPanel postId="p1" onCount={vi.fn()} />); expect(await screen.findByText('<script>alert(1)</script>')).toBeVisible(); expect(document.querySelector('script')).toBeNull(); });
  it('blocks whitespace submission and creates valid comments', async () => { vi.mocked(socialApi.createComment).mockResolvedValue({ ...item, body: 'new' }); render(<CommentPanel postId="p1" onCount={vi.fn()} />); const input = await screen.findByPlaceholderText('Yorum yaz...'); const button = screen.getByRole('button', { name: 'Gönder' }); expect(button).toBeDisabled(); fireEvent.change(input, { target: { value: 'new' } }); fireEvent.click(button); await waitFor(() => expect(socialApi.createComment).toHaveBeenCalledWith(expect.anything(), 'p1', 'new')); });
  it('optimistically toggles a comment like', async () => { vi.mocked(socialApi.likeComment).mockResolvedValue(); render(<CommentPanel postId="p1" onCount={vi.fn()} />); const button = await screen.findByRole('button', { name: 'Yorumu beğen' }); fireEvent.click(button); await waitFor(() => expect(socialApi.likeComment).toHaveBeenCalledWith(expect.anything(), 'c1')); });
});
