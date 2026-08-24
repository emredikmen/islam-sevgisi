import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { HadithController, MeHadithController } from './controllers/hadith.controller';
import { Hadith, HadithBook, HadithBookmark, HadithCollection, HadithOriginalSource, HadithOriginalText, HadithTopic, HadithTopicLink, HadithTranslation, HadithTranslationSource } from './entities/hadith.entities';
import { HadithRepository } from './repositories/hadith.repository';
import { HadithService } from './services/hadith.service';

@Module({ imports: [AuthModule, UserModule, TypeOrmModule.forFeature([HadithCollection, HadithBook, HadithOriginalSource, Hadith, HadithOriginalText, HadithTranslationSource, HadithTranslation, HadithTopic, HadithTopicLink, HadithBookmark])], controllers: [HadithController, MeHadithController], providers: [HadithRepository, HadithService] })
export class HadithModule {}
