import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { HomeSectionController } from './home-section.controller';
import { HomeSectionService } from './home-section.service';
import { HomeSectionRepository } from './repositories/home-section.repository';
import { HomeSection, HomeSectionSchema } from './schemas/home-section.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: HomeSection.name, schema: HomeSectionSchema }])],
  controllers: [HomeSectionController],
  providers: [HomeSectionService, HomeSectionRepository],
  exports: [HomeSectionService, HomeSectionRepository],
})
export class HomeSectionModule {}
