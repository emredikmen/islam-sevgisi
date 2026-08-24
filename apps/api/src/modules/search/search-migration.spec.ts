import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const migration = readFileSync(resolve(__dirname, '../../../../../database/liquibase/changelog/046-enable-search-indexes.yaml'), 'utf8');
describe('search migration', () => {
  it('enables pg_trgm and adds only domain-table indexes', () => { expect(migration).toContain('CREATE EXTENSION IF NOT EXISTS pg_trgm'); expect(migration).toContain('idx_profiles_username_trgm'); expect(migration).toContain('idx_posts_content_trgm'); expect(migration).not.toContain('search_documents'); });
  it('does not mutate canonical or production content', () => { expect(migration).not.toMatch(/UPDATE |INSERT |DELETE FROM/u); expect(migration).not.toContain('ALTER TABLE quran_ayahs'); });
});
