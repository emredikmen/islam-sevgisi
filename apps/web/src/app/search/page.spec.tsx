import { render, screen } from '@testing-library/react';
import Page from './page';

vi.mock('@/components/search/search-experience', () => ({ SearchExperience: ({ initialQuery, initialType }: { initialQuery: string; initialType?: string }) => <div data-testid="search-props">{initialQuery}|{initialType ?? 'ALL'}</div> }));

describe('Search page URL state', () => {
  it('accepts an exact supported domain', async () => { render(await Page({ searchParams: Promise.resolve({ q: 'dua', type: 'QURAN' }) })); expect(screen.getByTestId('search-props')).toHaveTextContent('dua|QURAN'); });
  it('degrades an invalid domain to all without forwarding arbitrary input', async () => { render(await Page({ searchParams: Promise.resolve({ q: 'dua', type: 'ADMIN' }) })); expect(screen.getByTestId('search-props')).toHaveTextContent('dua|ALL'); });
});
