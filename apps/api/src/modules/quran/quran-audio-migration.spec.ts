import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const migration = (name: string) => readFileSync(resolve(__dirname, `../../../../../database/liquibase/changelog/${name}`), 'utf8');
describe('Quran audio migrations', () => {
  const reciters = migration('040-create-quran-reciters.yaml'); const sources = migration('041-create-quran-audio-sources.yaml'); const tracks = migration('042-create-quran-surah-audio-tracks.yaml');
  it('enforces unique valid reciter codes and status', () => { expect(reciters).toContain('uq_quran_reciters_code'); expect(reciters).toContain("^[a-z0-9]+(-[a-z0-9]+)*$"); expect(reciters).toContain("status IN ('ACTIVE','INACTIVE')"); });
  it('keeps audio source provenance separate and license nullable', () => { expect(sources).toContain('uq_quran_audio_sources_code'); expect(sources).toContain('license_name varchar(255)'); expect(sources).not.toContain('license_name varchar(255) NOT NULL'); });
  it('requires all three track foreign keys', () => { expect(tracks).toContain('surah_id smallint NOT NULL'); expect(tracks).toContain('reciter_id uuid NOT NULL'); expect(tracks).toContain('source_id uuid NOT NULL'); });
  it('uses actual three-column track uniqueness', () => expect(tracks).toContain('UNIQUE (surah_id, reciter_id, source_id)'));
  it('requires exactly one storage or external locator', () => { expect(tracks).toContain('(storage_key IS NOT NULL)::integer + (external_url IS NOT NULL)::integer = 1'); expect(tracks).toContain("external_url ~ '^https?://'"); });
  it('limits mime types to audio', () => { expect(tracks).toContain('audio/mpeg'); expect(tracks).toContain('audio/mp4'); expect(tracks).toContain('audio/aac'); expect(tracks).toContain('audio/ogg'); });
  it('requires positive optional duration and lowercase SHA-256', () => { expect(tracks).toContain('duration_ms IS NULL OR duration_ms > 0'); expect(tracks).toContain("checksum_sha256 ~ '^[0-9a-f]{64}$'"); });
  it('does not create ayah audio or playback state', () => { expect(tracks).not.toContain('ayah_id'); expect(tracks).not.toContain('playback_position'); expect(tracks).not.toContain('is_default'); });
});
