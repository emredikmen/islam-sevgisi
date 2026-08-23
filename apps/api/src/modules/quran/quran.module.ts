import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '../user/user.module';
import { AuthModule } from '../auth/auth.module';
import { MeQuranController, QuranController } from './controllers/quran.controller';
import { QuranAyah, QuranBookmark, QuranProgress, QuranSurah, QuranTextSource, QuranTranslation, QuranTranslationSource } from './entities/quran.entities';
import { QuranRepository } from './repositories/quran.repository';
import { QuranService } from './services/quran.service';

@Module({ imports: [AuthModule, TypeOrmModule.forFeature([QuranSurah, QuranTextSource, QuranAyah, QuranTranslationSource, QuranTranslation, QuranProgress, QuranBookmark]), UserModule], controllers: [QuranController, MeQuranController], providers: [QuranRepository, QuranService] })
export class QuranModule {}
