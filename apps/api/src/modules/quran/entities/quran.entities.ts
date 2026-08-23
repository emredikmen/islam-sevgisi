import { QuranRevelationType, QuranTextSourceType } from '@islam-sevgisi/shared';
import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../user/entities/user.entity';

@Entity('quran_surahs')
export class QuranSurah {
  @PrimaryColumn({ type: 'smallint' }) id!: number;
  @Column({ name: 'surah_number', type: 'smallint', unique: true }) surahNumber!: number;
  @Column({ name: 'name_arabic' }) nameArabic!: string;
  @Column({ name: 'name_latin' }) nameLatin!: string;
  @Column({ name: 'name_turkish', type: 'varchar', nullable: true }) nameTurkish!: string | null;
  @Column({ name: 'revelation_type', type: 'varchar' }) revelationType!: QuranRevelationType;
  @Column({ name: 'ayah_count', type: 'smallint' }) ayahCount!: number;
  @Column({ name: 'revelation_order', type: 'smallint', nullable: true }) revelationOrder!: number | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('quran_text_sources')
export class QuranTextSource {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) code!: string;
  @Column() name!: string;
  @Column({ name: 'source_type', type: 'varchar' }) sourceType!: QuranTextSourceType;
  @Column({ name: 'language_code', type: 'varchar', nullable: true }) languageCode!: string | null;
  @Column({ type: 'varchar', nullable: true }) publisher!: string | null;
  @Column({ name: 'source_url', type: 'varchar', nullable: true }) sourceUrl!: string | null;
  @Column({ name: 'license_name', type: 'varchar', nullable: true }) licenseName!: string | null;
  @Column({ name: 'license_url', type: 'varchar', nullable: true }) licenseUrl!: string | null;
  @Column({ type: 'varchar', nullable: true }) version!: string | null;
  @Column({ name: 'attribution_text', type: 'text', nullable: true }) attributionText!: string | null;
  @Column({ name: 'is_active', default: true }) isActive!: boolean;
}

@Entity('quran_ayahs') @Index(['surahId', 'ayahNumber'], { unique: true })
export class QuranAyah {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'surah_id', type: 'smallint' }) surahId!: number;
  @ManyToOne(() => QuranSurah) @JoinColumn({ name: 'surah_id' }) surah!: QuranSurah;
  @Column({ name: 'ayah_number', type: 'smallint' }) ayahNumber!: number;
  @Column({ name: 'global_ayah_number', type: 'smallint', nullable: true }) globalAyahNumber!: number | null;
  @Column({ name: 'arabic_text', type: 'text' }) arabicText!: string;
  @Column({ name: 'arabic_text_source_id', type: 'uuid' }) arabicSourceId!: string;
  @ManyToOne(() => QuranTextSource) @JoinColumn({ name: 'arabic_text_source_id' }) arabicSource!: QuranTextSource;
  @Column({ name: 'transliteration', type: 'text', nullable: true }) transliterationText!: string | null;
  @Column({ name: 'transliteration_source_id', type: 'uuid', nullable: true }) transliterationSourceId!: string | null;
  @ManyToOne(() => QuranTextSource) @JoinColumn({ name: 'transliteration_source_id' }) transliterationSource!: QuranTextSource | null;
}

@Entity('quran_translation_sources')
export class QuranTranslationSource {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) code!: string;
  @Column() name!: string;
  @Column({ type: 'varchar', nullable: true }) translator!: string | null;
  @Column({ name: 'language_code' }) languageCode!: string;
  @Column({ type: 'varchar', nullable: true }) publisher!: string | null;
  @Column({ name: 'source_url', type: 'varchar', nullable: true }) sourceUrl!: string | null;
  @Column({ name: 'license_name', type: 'varchar', nullable: true }) licenseName!: string | null;
  @Column({ name: 'license_url', type: 'varchar', nullable: true }) licenseUrl!: string | null;
  @Column({ type: 'varchar', nullable: true }) version!: string | null;
  @Column({ name: 'attribution_text', type: 'text', nullable: true }) attributionText!: string | null;
  @Column({ name: 'is_active', default: true }) isActive!: boolean;
  @Column({ name: 'is_default', default: false }) isDefault!: boolean;
}

@Entity('quran_translations') @Index(['ayahId', 'translationSourceId'], { unique: true })
export class QuranTranslation {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'ayah_id', type: 'uuid' }) ayahId!: string;
  @ManyToOne(() => QuranAyah) @JoinColumn({ name: 'ayah_id' }) ayah!: QuranAyah;
  @Column({ name: 'translation_source_id', type: 'uuid' }) translationSourceId!: string;
  @ManyToOne(() => QuranTranslationSource) @JoinColumn({ name: 'translation_source_id' }) translationSource!: QuranTranslationSource;
  @Column({ name: 'text', type: 'text' }) translationText!: string;
}

@Entity('quran_progress')
export class QuranProgress {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid', unique: true }) userId!: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'user_id' }) user!: User;
  @Column({ name: 'surah_id', type: 'smallint' }) surahId!: number;
  @ManyToOne(() => QuranSurah) @JoinColumn({ name: 'surah_id' }) surah!: QuranSurah;
  @Column({ name: 'ayah_id', type: 'uuid' }) ayahId!: string;
  @ManyToOne(() => QuranAyah) @JoinColumn({ name: 'ayah_id' }) ayah!: QuranAyah;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('quran_bookmarks') @Index(['userId', 'ayahId'], { unique: true })
export class QuranBookmark {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @Column({ name: 'ayah_id', type: 'uuid' }) ayahId!: string;
  @ManyToOne(() => QuranAyah) @JoinColumn({ name: 'ayah_id' }) ayah!: QuranAyah;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
}
