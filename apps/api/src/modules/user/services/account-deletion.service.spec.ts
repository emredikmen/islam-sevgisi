import { HttpException, ServiceUnavailableException } from '@nestjs/common';
import { AccountDeletionService } from './account-deletion.service';

describe('AccountDeletionService', () => {
  const identity = { firebaseUid: 'uid', signInProvider: 'password', isAnonymous: false, authTime: Math.floor(Date.now() / 1000) };
  function setup() {
    const manager = { query: jest.fn().mockResolvedValue([]) };
    const dataSource = { query: jest.fn().mockResolvedValue([]), transaction: jest.fn(async (callback: (value: typeof manager) => unknown) => callback(manager)) };
    const firebase = { deleteUser: jest.fn() };
    const storage = { deleteObject: jest.fn() };
    return { service: new AccountDeletionService(dataSource as never, { get: jest.fn((_key: string, value: number) => value) } as never, firebase as never, storage as never), dataSource, manager, firebase, storage };
  }
  function deletionJob(manager: { query: jest.Mock }) {
    manager.query.mockResolvedValueOnce([{ id: 'user', status: 'ACTIVE' }]).mockResolvedValueOnce([]).mockResolvedValueOnce([]).mockResolvedValueOnce([]).mockResolvedValueOnce([{ id: 'job', userId: 'user', firebaseUid: 'uid', stage: 'INTENT_RECORDED' }]);
  }
  it('requires recent authentication for registered users', async () => { const { service } = setup(); await expect(service.deleteCurrent({ ...identity, authTime: 1 })).rejects.toBeInstanceOf(HttpException); });
  it('allows the current anonymous identity without fake reauthentication', async () => { const { service, manager, dataSource, firebase } = setup(); deletionJob(manager); dataSource.query.mockResolvedValueOnce([]); await service.deleteCurrent({ ...identity, isAnonymous: true }); expect(firebase.deleteUser).toHaveBeenCalledWith('uid'); });
  it('keeps a durable failed job when external cleanup fails', async () => { const { service, manager, dataSource, storage } = setup(); deletionJob(manager); dataSource.query.mockResolvedValueOnce([{ key: 'owned-key' }]); storage.deleteObject.mockRejectedValue(new Error('provider')); await expect(service.deleteCurrent(identity)).rejects.toBeInstanceOf(ServiceUnavailableException); expect(dataSource.query).toHaveBeenCalledWith(expect.stringContaining("status='FAILED'"), expect.any(Array)); });
});
