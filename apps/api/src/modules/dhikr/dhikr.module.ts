import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { DhikrController, MeDhikrController } from './controllers/dhikr.controller';
import { RoutineController } from './controllers/routine.controller';
import { Dhikr, DhikrCountOperation, DhikrGoal, DhikrProgress, DhikrRoutine, DhikrRoutineItem, DhikrSource } from './entities/dhikr.entities';
import { DhikrRepository } from './repositories/dhikr.repository';
import { RoutineRepository } from './repositories/routine.repository';
import { DhikrService } from './services/dhikr.service';
import { RoutineService } from './services/routine.service';

@Module({ imports: [AuthModule, UserModule, TypeOrmModule.forFeature([DhikrSource, Dhikr, DhikrGoal, DhikrProgress, DhikrCountOperation, DhikrRoutine, DhikrRoutineItem])], controllers: [DhikrController, MeDhikrController, RoutineController], providers: [DhikrRepository, DhikrService, RoutineRepository, RoutineService], exports: [DhikrService] })
export class DhikrModule {}
