import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PostAuthorDto } from './post-response.dto';

export class CreateCommentDto { @ApiProperty({ maxLength: 2000 }) @IsString() @MinLength(1) @MaxLength(2000) body!: string }
export class CommentListQueryDto { @Type(() => Number) @IsInt() @Min(1) @Max(50) limit = 20; @IsOptional() @IsString() cursor?: string }
export class CommentResponseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() body!: string;
  @ApiProperty({ type: PostAuthorDto }) author!: PostAuthorDto;
  @ApiProperty() likeCount!: number;
  @ApiProperty() viewerHasLiked!: boolean;
  @ApiProperty() viewerCanDelete!: boolean;
  @ApiProperty({ format: 'date-time' }) createdAt!: string;
}
export class CommentListResponseDto { @ApiProperty({ type: [CommentResponseDto] }) items!: CommentResponseDto[]; @ApiProperty({ nullable: true }) nextCursor!: string | null }
