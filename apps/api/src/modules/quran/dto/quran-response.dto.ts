import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { QuranRevelationType } from '@islam-sevgisi/shared';

export class QuranSurahSummaryDto {
  @ApiProperty({ minimum: 1, maximum: 114 }) number!: number;
  @ApiProperty() nameArabic!: string;
  @ApiProperty() nameLatin!: string;
  @ApiPropertyOptional({ nullable: true }) nameTurkish!: string | null;
  @ApiProperty() ayahCount!: number;
  @ApiProperty({ enum: QuranRevelationType }) revelationType!: QuranRevelationType;
  @ApiPropertyOptional({ nullable: true }) revelationOrder!: number | null;
}

export class QuranTranslationSourceDto {
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional({ nullable: true }) translator!: string | null;
  @ApiProperty() languageCode!: string;
  @ApiPropertyOptional({ nullable: true }) source!: string | null;
  @ApiPropertyOptional({ nullable: true }) version!: string | null;
  @ApiPropertyOptional({ nullable: true, description: 'Attribution required by the content source' }) attributionText!: string | null;
  @ApiProperty() isDefault!: boolean;
}

export class QuranTextSourceDto {
  @ApiProperty() code!: string;
  @ApiProperty() name!: string;
  @ApiPropertyOptional({ nullable: true }) publisher!: string | null;
  @ApiPropertyOptional({ nullable: true }) sourceUrl!: string | null;
  @ApiPropertyOptional({ nullable: true }) licenseName!: string | null;
  @ApiPropertyOptional({ nullable: true }) licenseUrl!: string | null;
  @ApiPropertyOptional({ nullable: true }) version!: string | null;
  @ApiPropertyOptional({ nullable: true, description: 'Attribution required by the text dataset' }) attributionText!: string | null;
}

export class QuranAyahDto {
  @ApiProperty() number!: number;
  @ApiPropertyOptional({ nullable: true }) globalNumber!: number | null;
  @ApiProperty() arabicText!: string;
  @ApiPropertyOptional({ nullable: true }) transliteration!: string | null;
  @ApiPropertyOptional({ nullable: true }) translation!: string | null;
}

export class QuranSurahDetailDto extends QuranSurahSummaryDto {
  @ApiPropertyOptional({ type: QuranTextSourceDto, nullable: true }) arabicSource!: QuranTextSourceDto | null;
  @ApiPropertyOptional({ type: QuranTranslationSourceDto, nullable: true }) translationSource!: QuranTranslationSourceDto | null;
  @ApiProperty({ type: [QuranAyahDto] }) ayahs!: QuranAyahDto[];
}

export class QuranAyahDetailDto extends QuranAyahDto {
  @ApiProperty({ type: QuranSurahSummaryDto }) surah!: QuranSurahSummaryDto;
  @ApiPropertyOptional({ type: QuranTranslationSourceDto, nullable: true }) translationSource!: QuranTranslationSourceDto | null;
  @ApiProperty({ type: QuranTextSourceDto }) arabicSource!: QuranTextSourceDto;
  @ApiPropertyOptional({ type: QuranTextSourceDto, nullable: true }) transliterationSource!: QuranTextSourceDto | null;
}

export class QuranTranslationListDto { @ApiProperty({ type: [QuranTranslationSourceDto] }) items!: QuranTranslationSourceDto[]; }

export class QuranProgressDto {
  @ApiProperty() surahNumber!: number;
  @ApiProperty() ayahNumber!: number;
  @ApiProperty() updatedAt!: Date;
}
export class QuranProgressResponseDto { @ApiPropertyOptional({ type: QuranProgressDto, nullable: true }) progress!: QuranProgressDto | null; }

export class QuranBookmarkDto {
  @ApiProperty() surahNumber!: number;
  @ApiProperty() surahNameLatin!: string;
  @ApiProperty() ayahNumber!: number;
  @ApiProperty() arabicText!: string;
  @ApiPropertyOptional({ nullable: true }) transliteration!: string | null;
  @ApiPropertyOptional({ nullable: true }) translation!: string | null;
  @ApiProperty() createdAt!: Date;
}
export class QuranBookmarkListDto {
  @ApiProperty({ type: [QuranBookmarkDto] }) items!: QuranBookmarkDto[];
  @ApiPropertyOptional({ nullable: true }) nextCursor!: string | null;
  @ApiPropertyOptional({ type: QuranTranslationSourceDto, nullable: true }) translationSource!: QuranTranslationSourceDto | null;
}
