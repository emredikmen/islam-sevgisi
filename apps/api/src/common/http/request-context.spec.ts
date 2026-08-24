import { resolveRequestId } from './request-context';

describe('resolveRequestId', () => {
  it('preserves a bounded safe request id', () => {
    expect(resolveRequestId('mobile-123.trace_1')).toBe('mobile-123.trace_1');
  });

  it.each([['contains spaces'], ['x'.repeat(65)], [['duplicate', 'headers']]])(
    'replaces an unsafe request id',
    (value) => {
      expect(resolveRequestId(value)).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u,
      );
    },
  );
});
