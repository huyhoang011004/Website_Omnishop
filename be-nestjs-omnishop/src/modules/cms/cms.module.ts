import { Module } from '@nestjs/common';
import { BannerModule } from './banner/banner.module';
import { BlogModule } from './blog/blog.module';
import { ContactModule } from './contact/contact.module';
import { HomeSectionModule } from './home-section/home-section.module';
import { ReviewModule } from './review/review.module';

@Module({
  imports: [BannerModule, BlogModule, ContactModule, HomeSectionModule, ReviewModule],
  exports: [BannerModule, BlogModule, ContactModule, HomeSectionModule, ReviewModule],
})
export class CmsModule {}
