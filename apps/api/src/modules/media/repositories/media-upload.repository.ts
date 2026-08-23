import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { MediaUpload } from '../entities/media-upload.entity';

@Injectable()
export class MediaUploadRepository {
  constructor(@InjectRepository(MediaUpload) private readonly repository: Repository<MediaUpload>) {}
  create(input: DeepPartial<MediaUpload>): MediaUpload { return this.repository.create(input); }
  save(upload: MediaUpload): Promise<MediaUpload> { return this.repository.save(upload); }
  findOwned(id: string, ownerUserId: string): Promise<MediaUpload | null> { return this.repository.findOneBy({ id, ownerUserId }); }
}
