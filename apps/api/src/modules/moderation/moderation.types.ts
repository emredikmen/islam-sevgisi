export enum AuthorizationRole { MODERATOR = 'MODERATOR', ADMIN = 'ADMIN' }
export enum ModerationAction { REPORT_CLAIMED='REPORT_CLAIMED', REPORT_RELEASED='REPORT_RELEASED', REPORT_RESOLVED='REPORT_RESOLVED', REPORT_REJECTED='REPORT_REJECTED', POST_REMOVED='POST_REMOVED', POST_RESTORED='POST_RESTORED', USER_SUSPENDED='USER_SUSPENDED', USER_REACTIVATED='USER_REACTIVATED' }
export type ModerationTargetType = 'REPORT' | 'POST' | 'USER';
export class ModerationConflictError extends Error { constructor(readonly code: string) { super(code); } }
