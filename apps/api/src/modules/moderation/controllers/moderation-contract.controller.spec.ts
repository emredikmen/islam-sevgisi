import { ModerationController } from './moderation.controller';

const identity = { firebaseUid: 'current', signInProvider: 'password', isAnonymous: false };

describe('ModerationController W11B contracts', () => {
  const setup = () => {
    const service = { suspendUserById: jest.fn(), reactivateUserById: jest.fn() };
    return { controller: new ModerationController(service as never), service };
  };

  it.each([['suspendUserById','suspendUserById'],['reactivateUserById','reactivateUserById']] as const)('%s delegates stable target ID with authenticated identity only',async(controllerMethod,serviceMethod)=>{const{controller,service}=setup();await controller[controllerMethod](identity,{userId:'10000000-0000-4000-8000-000000000001'},{reportId:'20000000-0000-4000-8000-000000000001'});expect(service[serviceMethod]).toHaveBeenCalledWith(identity,'10000000-0000-4000-8000-000000000001',{reportId:'20000000-0000-4000-8000-000000000001'});expect(JSON.stringify(service[serviceMethod].mock.calls)).not.toMatch(/actorId|actorRole|isAssignedToCurrentActor|MODERATOR|ADMIN/);});
});
