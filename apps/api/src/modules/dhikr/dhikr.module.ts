import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { DhikrController, MeDhikrController } from './controllers/dhikr.controller';
import { Dhikr, DhikrCountOperation, DhikrGoal, DhikrProgress, DhikrSource } from './entities/dhikr.entities';
import { DhikrRepository } from './repositories/dhikr.repository';
import { DhikrService } from './services/dhikr.service';

@Module({ imports: [AuthModule, UserModule, TypeOrmModule.forFeature([DhikrSource, Dhikr, DhikrGoal, DhikrProgress, DhikrCountOperation])], controllers: [DhikrController, MeDhikrController], providers: [DhikrRepository, DhikrService] })
export class DhikrModule {}
