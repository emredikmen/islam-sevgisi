'use client';

import type { User } from 'firebase/auth';
import { useCallback, useRef, useState } from 'react';
import { ApiClientError } from '@/lib/api-client';
import { dhikrApi } from './dhikr-api';
import type { DhikrState } from './types';

interface CountOperation { id: string; failed: boolean }

export function useDhikrCounter(user: User, dhikrId: string, currentCount: number, onState: (state: DhikrState) => void) {
  const queue = useRef<CountOperation[]>([]); const processing = useRef(false);
  const [pending, setPending] = useState<CountOperation[]>([]); const [error, setError] = useState<string | null>(null);
  const sync = () => setPending([...queue.current]);
  const drain = useCallback(async () => {
    if (processing.current) return; processing.current = true;
    while (queue.current[0]) {
      const operation = queue.current[0]; if (operation.failed) break;
      try { onState(await dhikrApi.count(user, dhikrId, operation.id, 1)); queue.current.shift(); sync(); }
      catch (cause) { operation.failed = true; setError(cause instanceof ApiClientError ? cause.message : 'Sayaç kaydedilemedi. Aynı işlem güvenle tekrar denenebilir.'); sync(); break; }
    }
    processing.current = false;
  }, [dhikrId, onState, user]);
  const increment = () => { queue.current.push({ id: crypto.randomUUID(), failed: false }); sync(); void drain(); };
  const retry = () => { const operation = queue.current.find((item) => item.failed); if (!operation) return; operation.failed = false; setError(null); sync(); void drain(); };
  return { displayedCount: currentCount + pending.length, pendingCount: pending.length, hasFailedOperation: pending.some((item) => item.failed), error, increment, retry };
}
