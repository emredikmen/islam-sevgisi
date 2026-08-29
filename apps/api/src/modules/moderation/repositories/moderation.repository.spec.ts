import{readFileSync}from'node:fs';import{resolve}from'node:path';
const source=readFileSync(resolve(__dirname,'moderation.repository.ts'),'utf8');
describe('ModerationRepository transaction and privacy invariants',()=>{
  it('serializes report claims with a row lock',()=>{expect(source).toContain('FOR UPDATE');expect(source).toContain("report.status==='IN_REVIEW'&&report.assigned===actorId");});
  it('does not permit silent claim stealing',()=>expect(source).toContain("report.status!=='PENDING'"));
  it.each(['claim','release','finalize','moderatePost','moderateUserByUsername','moderateUserById'])('%s uses a transaction',method=>{const start=source.indexOf(`async ${method}`);expect(source.slice(start,start+500)).toContain('this.dataSource.transaction');});
  it('writes audits through the same entity manager',()=>{expect(source).toContain('this.audit(manager');expect(source).toContain('INSERT INTO moderation_audit_logs');});
  it('keeps report decisions separate from post and user actions',()=>{const finalize=source.slice(source.indexOf('async finalize'),source.indexOf('async moderatePost'));expect(finalize).not.toContain('UPDATE posts');expect(finalize).not.toContain('UPDATE users');});
  it('never physically deletes post media',()=>{expect(source).not.toMatch(/DELETE FROM post_media|storage_key.*DELETE/iu);});
  it('rejects mismatched report target links',()=>{expect(source).toContain("rows[0].targetType!==targetType||rows[0].targetId!==targetId");});
  it('enforces self-action and role hierarchy',()=>{expect(source).toContain('target.id===actorId');expect(source).toContain('AuthorizationRole.ADMIN');expect(source).toContain('targetRoles.length>0');});
  it('targets application users by primary ID without requiring a profile',()=>{const method=source.slice(source.indexOf('private async moderateUser'),source.indexOf('private async audit'));expect(method).toContain('FROM users WHERE id=$1 FOR UPDATE');expect(method).not.toContain('JOIN profiles');});
  it('keeps username compatibility delegated to the canonical ID moderation path',()=>{const method=source.slice(source.indexOf('async moderateUserByUsername'),source.indexOf('async moderateUserById'));expect(method).toContain('this.moderateUser(manager,rows[0].id');});
  it('does not expose reporter email, phone, or Firebase identity',()=>{const projection=source.slice(source.indexOf('private reportProjection'));expect(projection).not.toContain('firebase_uid');expect(projection).not.toContain('phone_number');expect(projection).not.toContain('email');});
});
