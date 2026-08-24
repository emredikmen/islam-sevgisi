import { IsOptional, Matches } from 'class-validator';
export class QuranAudioQueryDto { @IsOptional() @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u) reciter?: string; }
