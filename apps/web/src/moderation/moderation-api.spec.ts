import { moderationApi } from './moderation-api';
const fetchMock=vi.fn();vi.stubGlobal('fetch',fetchMock);
vi.mock('@/lib/public-config',()=>({getPublicWebConfig:()=>({apiBaseUrl:'http://api.test'})}));
const user={getIdToken:vi.fn().mockResolvedValue('token')} as never;
beforeEach(()=>fetchMock.mockReset().mockResolvedValue(new Response(null,{status:204})));
describe('moderationApi',()=>{
  it('uses capability and opaque report cursor contracts',async()=>{fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({roles:[],canAccessModeration:false,canViewAudit:false}),{status:200,headers:{'content-type':'application/json'}}));await moderationApi.capabilities(user);expect(fetchMock).toHaveBeenCalledWith('http://api.test/v1/me/moderation-capabilities',expect.anything());fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({items:[],nextCursor:null}),{status:200,headers:{'content-type':'application/json'}}));await moderationApi.reports(user,{status:'PENDING',cursor:'opaque+/='});expect(fetchMock.mock.calls[1][0]).toContain('cursor=opaque%2B%2F%3D');});
  it('uses stable user ID routes and sends no authority input',async()=>{await moderationApi.suspendUserById(user,'user-id','report-id');const[url,init]=fetchMock.mock.calls[0] as [string,RequestInit];expect(url).toBe('http://api.test/v1/moderation/users/by-id/user-id/suspend');expect(init.body).toBe(JSON.stringify({reportId:'report-id'}));expect(init.body).not.toMatch(/actor|role|capabilit|isAssigned/iu);});
  it('handles release as 204 without expecting JSON',async()=>{await expect(moderationApi.release(user,'report-id')).resolves.toBeUndefined();});
});
