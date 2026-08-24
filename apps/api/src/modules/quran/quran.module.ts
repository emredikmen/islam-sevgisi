import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '../user/user.module';
import { AuthModule } from '../auth/auth.module';
import { MeQuranController, QuranController } from './controllers/quran.controller';
import { QuranAudioController } from './controllers/quran-audio.controller';
import { QuranAudioSource, QuranReciter, QuranSurahAudioTrack } from './entities/quran-audio.entities';
import { QuranAyah, QuranBookmark, QuranProgress, QuranSurah, QuranTextSource, QuranTranslation, QuranTranslationSource } from './entities/quran.entities';
import { QuranRepository } from './repositories/quran.repository';
import { QuranService } from './services/quran.service';
import { StorageModule } from '../storage/storage.module';
import { QuranAudioRepository } from './repositories/quran-audio.repository';
import { QuranAudioService } from './services/quran-audio.service';
import { QuranAudioUrlResolver } from './services/quran-audio-url.resolver';

@Module({ imports: [AuthModule, StorageModule, TypeOrmModule.forFeature([QuranSurah, QuranTextSource, QuranAyah, QuranTranslationSource, QuranTranslation, QuranProgress, QuranBookmark, QuranReciter, QuranAudioSource, QuranSurahAudioTrack]), UserModule], controllers: [QuranController, MeQuranController, QuranAudioController], providers: [QuranRepository, QuranService, QuranAudioRepository, QuranAudioService, QuranAudioUrlResolver] })
export class QuranModule {}
