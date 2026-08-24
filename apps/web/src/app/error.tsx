'use client';

import { ErrorState } from '@/components/ui';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="standalone-state"><ErrorState description="Sayfa şu anda gösterilemiyor. Lütfen yeniden dene." /><button className="button button--primary" onClick={reset}>Yeniden Dene</button></main>;
}
