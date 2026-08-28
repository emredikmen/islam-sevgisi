import { act, renderHook, waitFor } from '@testing-library/react';
import { dhikrApi } from './dhikr-api';
import { useDhikrCounter } from './use-dhikr-counter';
vi.mock('./dhikr-api', () => ({ dhikrApi: { count: vi.fn() } }));
const count = vi.mocked(dhikrApi.count); const user = { uid: 'safe' } as never;
const state = (currentCount: number) => ({ dhikrId: 'dhikr', currentCount, lifetimeCount: currentCount, targetCount: null, isGoalCompleted: false, lastCountedAt: null });

describe('useDhikrCounter', () => {
  let sequence = 0;
  beforeEach(() => { vi.clearAllMocks(); sequence = 0; vi.spyOn(crypto, 'randomUUID').mockImplementation(() => `10000000-0000-4000-8000-${String(++sequence).padStart(12, '0')}`); });
  afterEach(() => vi.restoreAllMocks());
  it('shows persisted count and serializes rapid optimistic taps without losing increments', async () => { let release!: () => void; count.mockImplementationOnce(() => new Promise((resolve) => { release = () => resolve(state(6)); })).mockResolvedValueOnce(state(7)).mockResolvedValueOnce(state(8)); const onState = vi.fn(); const { result } = renderHook(() => useDhikrCounter(user, 'dhikr', 5, onState)); act(() => { result.current.increment(); result.current.increment(); result.current.increment(); }); expect(result.current.displayedCount).toBe(8); expect(count).toHaveBeenCalledTimes(1); await act(async () => release()); await waitFor(() => expect(count).toHaveBeenCalledTimes(3)); expect(count.mock.calls.map((call) => call[2])).toEqual(['10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000003']); });
  it('retries the same logical action with the same operation id', async () => { count.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(state(6)); const { result } = renderHook(() => useDhikrCounter(user, 'dhikr', 5, vi.fn())); act(() => result.current.increment()); await waitFor(() => expect(result.current.hasFailedOperation).toBe(true)); const firstId = count.mock.calls[0][2]; act(() => result.current.retry()); await waitFor(() => expect(count).toHaveBeenCalledTimes(2)); expect(count.mock.calls[1][2]).toBe(firstId); });
});
