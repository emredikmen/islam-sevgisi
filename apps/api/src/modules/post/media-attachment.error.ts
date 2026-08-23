export type MediaAttachmentFailure = 'NOT_FOUND' | 'NOT_READY' | 'EXPIRED' | 'TOO_MANY_VIDEOS';

export class MediaAttachmentError extends Error {
  constructor(readonly failure: MediaAttachmentFailure) { super(failure); }
}
