export class StorageUnavailableError extends Error {
  constructor() { super('Object storage is unavailable'); }
}
