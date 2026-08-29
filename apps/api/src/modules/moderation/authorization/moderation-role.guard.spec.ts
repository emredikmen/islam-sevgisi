import { ForbiddenException } from '@nestjs/common';
import { AccountType } from '@islam-sevgisi/shared';
import { ModerationRoleGuard } from './moderation-role.guard';
import { AuthorizationRole } from '../moderation.types';
const context=(identity:unknown)=>({switchToHttp:()=>({getRequest:()=>({identity})}),getHandler:()=>class{},getClass:()=>class{}}) as never;
describe('ModerationRoleGuard',()=>{
  const setup=(roles:AuthorizationRole[])=>{const reflector={getAllAndOverride:jest.fn().mockReturnValue([AuthorizationRole.MODERATOR,AuthorizationRole.ADMIN])};const authorization={actor:jest.fn().mockResolvedValue({id:'actor',roles}),authorize:jest.fn().mockImplementation((actual:AuthorizationRole[],required:AuthorizationRole[])=>{if(actual.includes(AuthorizationRole.ADMIN)||required.some((role)=>actual.includes(role)))return;throw new ForbiddenException();})};return{guard:new ModerationRoleGuard(reflector as never,authorization as never),authorization};};
  it.each([AuthorizationRole.MODERATOR,AuthorizationRole.ADMIN])('allows database role %s',async(role)=>await expect(setup([role]).guard.canActivate(context({firebaseUid:'uid'}))).resolves.toBe(true));
  it.each([AccountType.STANDARD,AccountType.VERIFIED,AccountType.OFFICIAL])('rejects profile account type %s without DB role',async()=>await expect(setup([]).guard.canActivate(context({firebaseUid:'uid'}))).rejects.toBeInstanceOf(ForbiddenException));
  it('rejects missing identity',async()=>await expect(setup([]).guard.canActivate(context(undefined))).rejects.toBeInstanceOf(ForbiddenException));
  it('preserves inactive and guest rejection',async()=>{const{guard,authorization}=setup([]);authorization.actor.mockRejectedValue(new ForbiddenException());await expect(guard.canActivate(context({firebaseUid:'uid'}))).rejects.toBeInstanceOf(ForbiddenException);});
});
