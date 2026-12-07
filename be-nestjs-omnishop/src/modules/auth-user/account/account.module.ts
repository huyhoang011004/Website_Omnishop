import { Module } from '@nestjs/common';
import { MediaService } from '../../../common/utils/media.service';
import { AuthModule } from '../auth/auth.module';
import { StudentProfileModule } from '../student-profile/student-profile.module';
import { AccountAdminController } from './account.admin.controller';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';

@Module({
  imports: [StudentProfileModule, AuthModule],
  controllers: [AccountController, AccountAdminController],
  providers: [AccountService, MediaService],
  exports: [AccountService],
})
export class AccountModule {}
