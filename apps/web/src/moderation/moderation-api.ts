import type { User } from 'firebase/auth';
import { apiFetch } from '@/lib/api-client';
import type { CursorPage, ModerationAuditEntry, ModerationCapabilities, ModerationReport, ReportReason, ReportStatus, ReportTargetType } from './types';
type ReportFilters={status:ReportStatus;targetType?:ReportTargetType;reason?:ReportReason;cursor?:string;limit?:number};type AuditFilters={cursor?:string;limit?:number};
const query=(values:object)=>{const params=new URLSearchParams();Object.entries(values).forEach(([key,value])=>{if(value!==undefined)params.set(key,String(value));});return params.toString();};
const noteBody=(note?:string)=>JSON.stringify(note?.trim()?{note:note.trim()}:{});const actionBody=(reportId?:string)=>JSON.stringify(reportId?{reportId}:{});
export const moderationApi={
  capabilities:(user:User)=>apiFetch<ModerationCapabilities>(user,'/v1/me/moderation-capabilities'),
  reports:(user:User,filters:ReportFilters)=>apiFetch<CursorPage<ModerationReport>>(user,`/v1/moderation/reports?${query(filters)}`),
  report:(user:User,id:string)=>apiFetch<ModerationReport>(user,`/v1/moderation/reports/${encodeURIComponent(id)}`),
  claim:(user:User,id:string)=>apiFetch<ModerationReport>(user,`/v1/moderation/reports/${encodeURIComponent(id)}/claim`,{method:'POST'}),
  release:(user:User,id:string)=>apiFetch<void>(user,`/v1/moderation/reports/${encodeURIComponent(id)}/release`,{method:'POST'}),
  resolve:(user:User,id:string,note?:string)=>apiFetch<ModerationReport>(user,`/v1/moderation/reports/${encodeURIComponent(id)}/resolve`,{method:'POST',body:noteBody(note)}),
  reject:(user:User,id:string,note?:string)=>apiFetch<ModerationReport>(user,`/v1/moderation/reports/${encodeURIComponent(id)}/reject`,{method:'POST',body:noteBody(note)}),
  removePost:(user:User,id:string,reportId?:string)=>apiFetch<void>(user,`/v1/moderation/posts/${encodeURIComponent(id)}/remove`,{method:'POST',body:actionBody(reportId)}),
  restorePost:(user:User,id:string,reportId?:string)=>apiFetch<void>(user,`/v1/moderation/posts/${encodeURIComponent(id)}/restore`,{method:'POST',body:actionBody(reportId)}),
  suspendUserById:(user:User,id:string,reportId?:string)=>apiFetch<void>(user,`/v1/moderation/users/by-id/${encodeURIComponent(id)}/suspend`,{method:'POST',body:actionBody(reportId)}),
  reactivateUserById:(user:User,id:string,reportId?:string)=>apiFetch<void>(user,`/v1/moderation/users/by-id/${encodeURIComponent(id)}/reactivate`,{method:'POST',body:actionBody(reportId)}),
  audit:(user:User,filters:AuditFilters)=>apiFetch<CursorPage<ModerationAuditEntry>>(user,`/v1/moderation/audit-logs?${query(filters)}`),
};
