import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { QuranSurah } from './quran.entities';

@Entity('quran_reciters')
export class QuranReciter {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) code!: string;
  @Column({ name: 'display_name' }) displayName!: string;
  @Column({ name: 'name_arabic', type: 'varchar', nullable: true }) nameArabic!: string | null;
  @Column({ name: 'country_code', type: 'varchar', nullable: true }) countryCode!: string | null;
  @Column() status!: 'ACTIVE' | 'INACTIVE';
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('quran_audio_sources')
export class QuranAudioSource {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) code!: string;
  @Column() name!: string;
  @Column({ type: 'varchar', nullable: true }) provider!: string | null;
  @Column({ name: 'source_url', type: 'varchar', nullable: true }) sourceUrl!: string | null;
  @Column({ name: 'license_name', type: 'varchar', nullable: true }) licenseName!: string | null;
  @Column({ name: 'license_url', type: 'varchar', nullable: true }) licenseUrl!: string | null;
  @Column({ name: 'attribution_text', type: 'text', nullable: true }) attributionText!: string | null;
  @Column({ type: 'varchar', nullable: true }) version!: string | null;
  @Column({ name: 'is_active', default: true }) isActive!: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('quran_surah_audio_tracks') @Index(['surahId', 'reciterId', 'sourceId'], { unique: true })
export class QuranSurahAudioTrack {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'surah_id', type: 'smallint' }) surahId!: number;
  @ManyToOne(() => QuranSurah) @JoinColumn({ name: 'surah_id' }) surah!: QuranSurah;
  @Column({ name: 'reciter_id', type: 'uuid' }) reciterId!: string;
  @ManyToOne(() => QuranReciter) @JoinColumn({ name: 'reciter_id' }) reciter!: QuranReciter;
  @Column({ name: 'source_id', type: 'uuid' }) sourceId!: string;
  @ManyToOne(() => QuranAudioSource) @JoinColumn({ name: 'source_id' }) source!: QuranAudioSource;
  @Column({ name: 'storage_key', type: 'varchar', nullable: true }) storageKey!: string | null;
  @Column({ name: 'external_url', type: 'text', nullable: true }) externalUrl!: string | null;
  @Column({ name: 'mime_type' }) mimeType!: string;
  @Column({ name: 'duration_ms', type: 'bigint', nullable: true, transformer: { to: (value: number | null) => value, from: (value: string | null) => value === null ? null : Number(value) } }) durationMs!: number | null;
  @Column({ name: 'checksum_sha256', type: 'varchar', nullable: true }) checksumSha256!: string | null;
  @Column() status!: 'ACTIVE' | 'INACTIVE';
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}
