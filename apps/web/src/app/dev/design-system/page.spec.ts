import { isDesignSystemAvailable } from './page';

describe('design system route availability', () => {
  it('is available during development', () => {
    expect(isDesignSystemAvailable('development')).toBe(true);
  });

  it('is unavailable in production', () => {
    expect(isDesignSystemAvailable('production')).toBe(false);
  });
});
