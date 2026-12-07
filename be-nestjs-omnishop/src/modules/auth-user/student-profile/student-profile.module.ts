import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MediaService } from '../../../common/utils/media.service';
import { StudentProfileRepository } from './repositories/student-profile.repository';
import { StudentProfile, StudentProfileSchema } from './schemas/student-profile.schema';
import { StudentProfileController } from './student-profile.controller';
import { StudentProfileService } from './student-profile.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: StudentProfile.name, schema: StudentProfileSchema }]),
  ],
  controllers: [StudentProfileController],
  providers: [StudentProfileRepository, StudentProfileService, MediaService],
  exports: [StudentProfileRepository, StudentProfileService],
})
export class StudentProfileModule {}
