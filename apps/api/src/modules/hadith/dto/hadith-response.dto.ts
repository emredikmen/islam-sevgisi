import { ApiProperty } from '@nestjs/swagger';

export class HadithCollectionDto { @ApiProperty() code!: string; @ApiProperty() name!: string; @ApiProperty({ nullable: true }) compiler!: string | null; }
export class HadithCollectionListDto { @ApiProperty({ type: [HadithCollectionDto] }) items!: HadithCollectionDto[]; }
export class HadithBookDto { @ApiProperty() code!: string; @ApiProperty({ nullable: true }) bookNumber!: string | null; @ApiProperty() title!: string; }
export class HadithBookListDto { @ApiProperty({ type: [HadithBookDto] }) items!: HadithBookDto[]; }
export class HadithSourceDto { @ApiProperty() code!: string; @ApiProperty() name!: string; @ApiProperty({ nullable: true }) sourceUrl!: string | null; @ApiProperty({ nullable: true }) version!: string | null; @ApiProperty({ nullable: true }) attributionText!: string | null; }
export class HadithTranslationSourceDto extends HadithSourceDto { @ApiProperty({ nullable: true }) translator!: string | null; @ApiProperty() languageCode!: string; @ApiProperty({ nullable: true }) licenseName!: string | null; @ApiProperty({ nullable: true }) licenseUrl!: string | null; }
export class HadithTranslationSourceListDto { @ApiProperty({ type: [HadithTranslationSourceDto] }) items!: HadithTranslationSourceDto[]; }
export class HadithTopicDto { @ApiProperty() code!: string; @ApiProperty() name!: string; }
export class HadithTopicListDto { @ApiProperty({ type: [HadithTopicDto] }) items!: HadithTopicDto[]; }
export class HadithTextDto { @ApiProperty() text!: string; @ApiProperty({ type: HadithSourceDto }) source!: HadithSourceDto; }
export class HadithTranslationDto { @ApiProperty() text!: string; @ApiProperty({ type: HadithTranslationSourceDto }) source!: HadithTranslationSourceDto; }
export class HadithDetailDto {
  @ApiProperty({ type: HadithCollectionDto }) collection!: HadithCollectionDto;
  @ApiProperty({ type: HadithBookDto, nullable: true }) book!: HadithBookDto | null;
  @ApiProperty() reference!: string; @ApiProperty() referenceKey!: string;
  @ApiProperty({ type: HadithTextDto, nullable: true }) original!: HadithTextDto | null;
  @ApiProperty({ type: HadithTranslationDto, nullable: true }) translation!: HadithTranslationDto | null;
  @ApiProperty({ type: [HadithTopicDto] }) topics!: HadithTopicDto[];
  @ApiProperty() isBookmarked!: boolean;
}
export class HadithListDto { @ApiProperty({ type: [HadithDetailDto] }) items!: HadithDetailDto[]; @ApiProperty({ nullable: true }) nextCursor!: string | null; }
