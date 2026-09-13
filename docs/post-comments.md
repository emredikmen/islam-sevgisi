# Post comments

Post comments are stored in `post_comments` and are exposed through the versioned API. Comments are plain text (maximum 2,000 characters), listed oldest-first with a stable `(created_at, id)` cursor, and soft-deleted rather than removed from the audit trail.

## API

- `POST /v1/posts/:postId/comments` creates a comment for an active registered user.
- `GET /v1/posts/:postId/comments?limit=...&cursor=...` lists visible comments.
- `POST /v1/comments/:commentId/like` and `DELETE /v1/comments/:commentId/like` are idempotent.
- `DELETE /v1/comments/:commentId` soft-deletes an author's own comment.
- `POST /v1/comments/:commentId/report` uses the existing generic report workflow.

Comment reads, counts, likes and creation all apply the existing bidirectional block visibility rule. Post responses include `commentCount`; counts are calculated in the post query so rendering a feed does not issue one query per post. Comment bodies are rendered as text and are never treated as HTML.

Account deletion removes authored comments and comment likes. The moderation queue accepts comment reports as a foundation; comment-specific moderation actions remain a follow-up hardening item.
