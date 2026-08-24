import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../user/entities/user.entity';

@Entity('hadith_collections')
export class HadithCollection {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) code!: string;
  @Column() name!: string;
  @Column({ type: 'varchar', nullable: true }) compiler!: string | null;
  @Column({ type: 'text', nullable: true }) description!: string | null;
  @Column() status!: 'ACTIVE' | 'INACTIVE';
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('hadith_books') @Index(['collectionId', 'code'], { unique: true }) @Index(['collectionId', 'sortOrder'], { unique: true })
export class HadithBook {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'collection_id', type: 'uuid' }) collectionId!: string;
  @ManyToOne(() => HadithCollection) @JoinColumn({ name: 'collection_id' }) collection!: HadithCollection;
  @Column() code!: string;
  @Column({ name: 'book_number', type: 'varchar', nullable: true }) bookNumber!: string | null;
  @Column() title!: string;
  @Column({ name: 'sort_order' }) sortOrder!: number;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

abstract class HadithSourceBase {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) code!: string;
  @Column() name!: string;
  @Column({ type: 'varchar', nullable: true }) publisher!: string | null;
  @Column({ name: 'source_url', type: 'varchar', nullable: true }) sourceUrl!: string | null;
  @Column({ name: 'license_name', type: 'varchar', nullable: true }) licenseName!: string | null;
  @Column({ name: 'license_url', type: 'varchar', nullable: true }) licenseUrl!: string | null;
  @Column({ type: 'varchar', nullable: true }) version!: string | null;
  @Column({ name: 'attribution_text', type: 'text', nullable: true }) attributionText!: string | null;
  @Column({ name: 'is_active', default: true }) isActive!: boolean;
  @Column({ name: 'is_default', default: false }) isDefault!: boolean;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('hadith_original_sources')
export class HadithOriginalSource extends HadithSourceBase {}

@Entity('hadith_translation_sources')
export class HadithTranslationSource extends HadithSourceBase {
  @Column({ type: 'varchar', nullable: true }) translator!: string | null;
  @Column({ name: 'language_code' }) languageCode!: string;
}

@Entity('hadiths') @Index(['collectionId', 'referenceKey'], { unique: true }) @Index(['collectionId', 'collectionSequence'], { unique: true })
export class Hadith {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'collection_id', type: 'uuid' }) collectionId!: string;
  @ManyToOne(() => HadithCollection) @JoinColumn({ name: 'collection_id' }) collection!: HadithCollection;
  @Column({ name: 'book_id', type: 'uuid', nullable: true }) bookId!: string | null;
  @ManyToOne(() => HadithBook) @JoinColumn({ name: 'book_id' }) book!: HadithBook | null;
  @Column({ name: 'reference_key' }) referenceKey!: string;
  @Column({ name: 'display_reference' }) displayReference!: string;
  @Column({ name: 'collection_sequence' }) collectionSequence!: number;
  @Column() status!: 'ACTIVE' | 'INACTIVE' | 'REMOVED';
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('hadith_original_texts') @Index(['hadithId', 'sourceId'], { unique: true })
export class HadithOriginalText {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'hadith_id', type: 'uuid' }) hadithId!: string;
  @Column({ name: 'source_id', type: 'uuid' }) sourceId!: string;
  @Column({ type: 'text' }) text!: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
}

@Entity('hadith_translations') @Index(['hadithId', 'sourceId'], { unique: true })
export class HadithTranslation {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'hadith_id', type: 'uuid' }) hadithId!: string;
  @Column({ name: 'source_id', type: 'uuid' }) sourceId!: string;
  @Column({ type: 'text' }) text!: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
}

@Entity('hadith_topics')
export class HadithTopic {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ unique: true }) code!: string;
  @Column() name!: string;
  @Column() status!: 'ACTIVE' | 'INACTIVE';
  @Column({ name: 'sort_order', type: 'integer', nullable: true }) sortOrder!: number | null;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt!: Date;
}

@Entity('hadith_topic_links')
export class HadithTopicLink {
  @PrimaryColumn({ name: 'hadith_id', type: 'uuid' }) hadithId!: string;
  @PrimaryColumn({ name: 'topic_id', type: 'uuid' }) topicId!: string;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
}

@Entity('hadith_bookmarks') @Index(['userId', 'hadithId'], { unique: true })
export class HadithBookmark {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column({ name: 'user_id', type: 'uuid' }) userId!: string;
  @ManyToOne(() => User) @JoinColumn({ name: 'user_id' }) user!: User;
  @Column({ name: 'hadith_id', type: 'uuid' }) hadithId!: string;
  @ManyToOne(() => Hadith) @JoinColumn({ name: 'hadith_id' }) hadith!: Hadith;
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt!: Date;
}
