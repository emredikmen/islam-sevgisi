import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { StorageModule } from '../storage/storage.module';
import { UserModule } from '../user/user.module';
import { MediaUploadsController } from './controllers/media-uploads.controller';
import { MediaUpload } from './entities/media-upload.entity';
import { MediaUploadRepository } from './repositories/media-upload.repository';
import { MediaUploadService } from './services/media-upload.service';

@Module({
  imports: [AuthModule, UserModule, StorageModule, TypeOrmModule.forFeature([MediaUpload])],
  controllers: [MediaUploadsController], providers: [MediaUploadRepository, MediaUploadService],
  exports: [TypeOrmModule],
})
export class MediaModule {}
