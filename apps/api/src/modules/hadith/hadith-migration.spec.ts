import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const migration = (number: string) => readFileSync(resolve(__dirname, `../../../../../database/liquibase/changelog/${number}`), 'utf8');
describe('Hadith migrations', () => {
  const collections = migration('030-create-hadith-collections.yaml');
  const books = migration('031-create-hadith-books.yaml');
  const originals = migration('032-create-hadith-original-sources.yaml');
  const hadiths = migration('033-create-hadiths.yaml');
  const originalTexts = migration('034-create-hadith-original-texts.yaml');
  const translationSources = migration('035-create-hadith-translation-sources.yaml');
  const translations = migration('036-create-hadith-translations.yaml');
  const topics = migration('037-create-hadith-topics.yaml');
  const links = migration('038-create-hadith-topic-links.yaml');
  const bookmarks = migration('039-create-hadith-bookmarks.yaml');
  it('validates unique lowercase collection and topic codes', () => { expect(collections).toContain('uq_hadith_collections_code'); expect(collections).toContain("^[a-z0-9]+(-[a-z0-9]+)*$"); expect(topics).toContain('uq_hadith_topics_code'); });
  it('uses actual composite book constraints', () => { expect(books).toContain('UNIQUE (collection_id, code)'); expect(books).toContain('UNIQUE (collection_id, sort_order)'); });
  it('uses actual composite hadith identity constraints', () => { expect(hadiths).toContain('UNIQUE (collection_id, reference_key)'); expect(hadiths).toContain('UNIQUE (collection_id, collection_sequence)'); });
  it('separates bibliographic, original, and translation provenance', () => { expect(originals).toContain('hadith_original_sources'); expect(translationSources).toContain('hadith_translation_sources'); expect(originals).not.toContain('language_code'); expect(translationSources).toContain('language_code'); });
  it('allows unknown source licenses', () => { expect(originals).toContain('license_name varchar(255)'); expect(translationSources).toContain('license_name varchar(255)'); expect(originals).not.toContain('license_name varchar(255) NOT NULL'); });
  it('constrains source payloads by hadith and source', () => { expect(originalTexts).toContain('UNIQUE (hadith_id, source_id)'); expect(translations).toContain('UNIQUE (hadith_id, source_id)'); expect(originalTexts).toContain('length(btrim(text)) > 0'); });
  it('uses a composite topic-link primary key', () => expect(links).toContain('PRIMARY KEY (hadith_id, topic_id)'));
  it('keeps bookmarks private and unique by user and hadith', () => { expect(bookmarks).toContain('UNIQUE (user_id, hadith_id)'); expect(bookmarks).toContain('idx_hadith_bookmarks_user_created'); });
});
