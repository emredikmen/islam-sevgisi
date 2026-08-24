import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { StorageModule } from '../storage/storage.module';
import { UserModule } from '../user/user.module';
import { SearchController } from './controllers/search.controller';
import { SearchRepository } from './repositories/search.repository';
import { SearchService } from './services/search.service';

@Module({ imports: [AuthModule, StorageModule, UserModule], controllers: [SearchController], providers: [SearchRepository, SearchService] })
export class SearchModule {}
