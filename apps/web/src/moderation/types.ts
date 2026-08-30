export type ModerationRole = 'MODERATOR' | 'ADMIN';
export type ReportStatus = 'PENDING' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED';
export type ReportTargetType = 'USER' | 'POST' | 'COMMENT';
export type ReportReason = 'SPAM' | 'HARASSMENT' | 'HATE' | 'FALSE_RELIGIOUS_INFORMATION' | 'SEXUAL_CONTENT' | 'VIOLENCE' | 'OTHER';
export type ModerationAction = 'REPORT_CLAIMED' | 'REPORT_RELEASED' | 'REPORT_RESOLVED' | 'REPORT_REJECTED' | 'POST_REMOVED' | 'POST_RESTORED' | 'USER_SUSPENDED' | 'USER_REACTIVATED';
export interface ModerationCapabilities { roles: ModerationRole[]; canAccessModeration: boolean; canViewAudit: boolean }
export interface UserReportTarget { username: string | null; displayName: string | null; status: 'ACTIVE' | 'SUSPENDED' | 'DELETED' }
export interface PostReportTarget { id: string; content: string; status: 'ACTIVE' | 'REMOVED' | 'DELETED'; authorUsername: string | null }
export interface ModerationReport { id:string;targetType:ReportTargetType;targetId:string;reason:ReportReason;status:ReportStatus;description:string|null;createdAt:string;reviewedAt:string|null;resolutionNote:string|null;reporterUsername:string|null;reporterDisplayName:string|null;assignedUsername:string|null;assignedDisplayName:string|null;target:UserReportTarget|PostReportTarget|null;isAssignedToCurrentActor:boolean }
export interface CursorPage<T> { items:T[];nextCursor:string|null }
export interface ModerationAuditEntry { id:string;action:ModerationAction;targetType:'REPORT'|'POST'|'USER';targetId:string;reportId:string|null;metadata:Record<string,unknown>|null;createdAt:string;actorUsername:string;actorDisplayName:string }
