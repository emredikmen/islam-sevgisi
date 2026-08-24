import {readFileSync} from 'node:fs';import{resolve}from'node:path';
const read=(name:string)=>readFileSync(resolve(__dirname,`../../../../../database/liquibase/changelog/${name}`),'utf8');
describe('moderation migrations',()=>{const roles=read('047-create-user-roles.yaml'),reports=read('048-extend-reports-for-moderation.yaml'),audit=read('049-create-moderation-audit-logs.yaml');
  it('separates roles with composite uniqueness',()=>{expect(roles).toContain('UNIQUE (user_id, role)');expect(roles).toContain("role IN ('MODERATOR','ADMIN')");expect(roles).not.toContain('account_type');});
  it('enforces report workflow state',()=>{expect(reports).toContain('assigned_moderator_user_id');expect(reports).toContain("status='IN_REVIEW'");expect(reports).toContain("status IN ('RESOLVED','REJECTED')");});
  it('creates append-only controlled audit storage',()=>{expect(audit).toContain('moderation_audit_logs');expect(audit).toContain('REPORT_CLAIMED');expect(audit).toContain('USER_REACTIVATED');expect(audit).not.toMatch(/UPDATE moderation_audit_logs|DELETE FROM moderation_audit_logs/u);});
});
