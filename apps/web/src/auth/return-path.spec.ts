import { describe, expect, it } from 'vitest';
import { safeReturnPath } from './return-path';

describe('safeReturnPath', () => {
  it('accepts an internal path', () => expect(safeReturnPath('/profile/demo?tab=posts')).toBe('/profile/demo?tab=posts'));
  it('rejects an absolute URL', () => expect(safeReturnPath('https://evil.example')).toBe('/'));
  it('rejects protocol-relative URLs', () => expect(safeReturnPath('//evil.example')).toBe('/'));
  it('rejects backslash redirect tricks', () => expect(safeReturnPath('/\\evil.example')).toBe('/'));
  it('uses the supplied fallback', () => expect(safeReturnPath(undefined, '/feed')).toBe('/feed'));
});
