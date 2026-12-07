import { Global, Module } from '@nestjs/common';
import { RevalidateService } from './services/revalidate.service';
import { EmailService } from './utils/email.service';
import { MediaService } from './utils/media.service';

@Global()
@Module({
  providers: [RevalidateService, MediaService, EmailService],
  exports: [RevalidateService, MediaService, EmailService],
})
export class CommonModule {}
