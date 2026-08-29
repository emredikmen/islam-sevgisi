import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UserModule } from '../user/user.module';
import { ModerationRoleGuard } from './authorization/moderation-role.guard';
import { ModerationAuthorizationService } from './authorization/moderation-authorization.service';
import { ModerationAuditController, ModerationCapabilitiesController, ModerationController } from './controllers/moderation.controller';
import { ModerationRepository } from './repositories/moderation.repository';
import { ModerationService } from './services/moderation.service';
@Module({imports:[AuthModule,UserModule],controllers:[ModerationController,ModerationAuditController,ModerationCapabilitiesController],providers:[ModerationRepository,ModerationService,ModerationRoleGuard,ModerationAuthorizationService]})
export class ModerationModule{}
