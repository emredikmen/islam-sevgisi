import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'node:path';
import { environmentValidationSchema } from './config/environment.validation';
import { HealthModule } from './common/health/health.module';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { PostModule } from './modules/post/post.module';
import { MediaModule } from './modules/media/media.module';
import { QuranModule } from './modules/quran/quran.module';
import { DhikrModule } from './modules/dhikr/dhikr.module';
import { PrayerModule } from './modules/prayer/prayer.module';
import { HadithModule } from './modules/hadith/hadith.module';
import { NotificationModule } from './modules/notification/notification.module';
import { SearchModule } from './modules/search/search.module';
import { ModerationModule } from './modules/moderation/moderation.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: join(__dirname, '../../../.env'),
      validationSchema: environmentValidationSchema,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.getOrThrow<string>('DB_HOST'),
        port: config.getOrThrow<number>('DB_PORT'),
        database: config.getOrThrow<string>('DB_NAME'),
        username: config.getOrThrow<string>('DB_USER'),
        password: config.getOrThrow<string>('DB_PASSWORD'),
        autoLoadEntities: true,
        synchronize: false,
        migrationsRun: false,
      }),
    }),
    AuthModule,
    HealthModule,
    UserModule,
    PostModule,
    MediaModule,
    QuranModule,
    DhikrModule,
    PrayerModule,
    HadithModule,
    NotificationModule,
    SearchModule,
    ModerationModule,
  ],
})
export class AppModule {}
